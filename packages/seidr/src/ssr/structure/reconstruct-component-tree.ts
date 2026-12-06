import { encodeBase62 } from "@fimbul-works/futhark";
import { isStr } from "@fimbul-works/hvat";
import { getMarkerRegistry } from "../../component/component-registry.js";
import { isMarkerComment } from "../../component/type-guards.js";
import {
  TAG_COMMENT,
  TAG_COMPONENT_PREFIX,
  TAG_DETACHED_PREFIX,
  TAG_EXTERNAL_REF_PREFIX,
  TAG_TEXT,
} from "../../constants.js";
import { isCommentNode, isElementNode, isTextNode } from "../../dom/type-guards.js";
import type { ComponentTreeNode, StructureMapTuple } from "./types.js";

/**
 * Builds a complete virtual DOM tree from hydration component data while
 * simultaneously synchronizing with physical DOM nodes.
 */
export const reconstructComponentTree = (
  rootNodes: ChildNode[],
  componentStructures: Record<string, StructureMapTuple[]>,
): ComponentTreeNode[] => {
  const componentIds = Object.keys(componentStructures);
  const rootComponentId = componentIds[0];

  const base62ToCompId = new Map<string, string>();
  componentIds.forEach((compId, idx) => {
    base62ToCompId.set(encodeBase62(idx), compId);
  });

  const parseExternalRef = (ref: string): { compId: string; index: number } | null => {
    if (!ref.startsWith(TAG_EXTERNAL_REF_PREFIX)) {
      return null;
    }
    const colonIdx = ref.indexOf(":", TAG_EXTERNAL_REF_PREFIX.length);
    if (colonIdx === -1) {
      return null;
    }
    const base62 = ref.slice(TAG_EXTERNAL_REF_PREFIX.length, colonIdx);
    const index = Number(ref.slice(colonIdx + 1));
    const compId = base62ToCompId.get(base62);
    if (!compId || Number.isNaN(index)) {
      return null;
    }
    return { compId, index };
  };

  // Pre-collect creation indices owned by one component that were projected into another
  const externalChildren = new Map<string, Set<number>>();
  const markExternalChild = (compId: string, index: number) => {
    let set = externalChildren.get(compId);
    if (!set) {
      set = new Set<number>();
      externalChildren.set(compId, set);
    }
    set.add(index);
  };

  for (const tuples of Object.values(componentStructures)) {
    for (const [tag, ...refs] of tuples) {
      const tagRef = parseExternalRef(tag);
      if (tagRef) {
        markExternalChild(tagRef.compId, tagRef.index);
      }
      for (const ref of refs) {
        if (isStr(ref)) {
          const childRef = parseExternalRef(ref);
          if (childRef) {
            markExternalChild(childRef.compId, childRef.index);
          }
        }
      }
    }
  }

  // State for synchronization
  let currentDomNodes = rootNodes;
  let currentDomIndex = 0;

  const skipMarkers = () => {
    while (currentDomIndex < currentDomNodes.length) {
      const node = currentDomNodes[currentDomIndex];
      if (isMarkerComment(node)) {
        const data = (node as Comment).data || (node as Comment).textContent || "";
        const isStart = data.startsWith(TAG_COMPONENT_PREFIX);
        const id = isStart ? data.slice(TAG_COMPONENT_PREFIX.length) : data.slice(1);

        const state = getMarkerRegistry();
        const markers = state.get(id) || ([null, null] as unknown as [Comment, Comment]);
        if (isStart) {
          markers[0] = node as Comment;
        } else {
          markers[1] = node as Comment;
        }
        state.set(id, markers);
        currentDomIndex++;
      } else {
        break;
      }
    }
  };

  /**
   * Recursive builder that consumes DOM nodes from the CURRENT sibling list.
   */
  const buildTree = (componentId: string, isTreeMismatched: boolean = false): ComponentTreeNode[] => {
    const tuples = componentStructures[componentId];
    if (!tuples) {
      return [];
    }

    // Identify inner children of THIS component (and any projected externally into another component)
    const isInnerChild = new Set<number>(externalChildren.get(componentId));
    tuples.forEach(([tag, ...refs]) => {
      if (!tag.startsWith(TAG_COMPONENT_PREFIX) && !tag.startsWith(TAG_EXTERNAL_REF_PREFIX)) {
        refs.forEach((childRef) => {
          if (!isStr(childRef)) {
            isInnerChild.add(childRef);
          }
        });
      }
    });

    const buildNode = (
      ownerCompId: string,
      creationIndex: number,
      isMismatched: boolean = isTreeMismatched,
    ): ComponentTreeNode => {
      const ownerTuples = componentStructures[ownerCompId];
      const [tag, ...refs] = ownerTuples[creationIndex];

      if (tag.startsWith(TAG_EXTERNAL_REF_PREFIX)) {
        const extRef = parseExternalRef(tag);
        if (extRef) {
          return buildNode(extRef.compId, extRef.index, isMismatched);
        }
      }

      const id = tag.startsWith(TAG_COMPONENT_PREFIX) ? tag.slice(TAG_COMPONENT_PREFIX.length) : undefined;

      skipMarkers();

      const node: ComponentTreeNode = { creationIndex, ownerComponentId: ownerCompId, tag, isMismatched };

      if (id) {
        node.id = id;
        node.children = buildTree(id, node.isMismatched);
      } else {
        const domNode = currentDomNodes[currentDomIndex];
        node.domNode = domNode;
        if (domNode) {
          // Check for mismatch
          if (isElementNode(domNode)) {
            if (tag !== domNode.tagName.toLowerCase()) {
              console.warn(
                `[seidr:hydration] Tag mismatch at index ${creationIndex}: expected ${tag}, got ${domNode.tagName.toLowerCase()}`,
                node,
                domNode,
              );
              node.isMismatched = true;
            }
          } else if (isTextNode(domNode)) {
            if (tag !== TAG_TEXT) {
              node.isMismatched = true;
            }
          } else if (isCommentNode(domNode)) {
            if (tag !== TAG_COMMENT) {
              node.isMismatched = true;
            }
          }
        }
        currentDomIndex++;

        if (refs.length > 0 || (domNode && domNode.childNodes.length > 0)) {
          const savedNodes = currentDomNodes;
          const savedIndex = currentDomIndex;
          currentDomNodes = domNode ? Array.from(domNode.childNodes) : [];
          currentDomIndex = 0;
          if (refs.length > 0) {
            node.children = refs.map((ref) => {
              if (isStr(ref)) {
                const extRef = parseExternalRef(ref);
                if (extRef) {
                  return buildNode(extRef.compId, extRef.index, node.isMismatched);
                }
              }
              return buildNode(ownerCompId, Number(ref), node.isMismatched);
            });
          }
          skipMarkers();
          currentDomNodes = savedNodes;
          currentDomIndex = savedIndex;
        }
      }

      return node;
    };

    const result = tuples
      .map((_, idx) => idx)
      .filter((idx) => !isInnerChild.has(idx) && !tuples[idx][0].startsWith(TAG_DETACHED_PREFIX))
      .map((idx) => buildNode(componentId, idx, isTreeMismatched));

    skipMarkers();
    return result;
  };

  return buildTree(rootComponentId);
};
