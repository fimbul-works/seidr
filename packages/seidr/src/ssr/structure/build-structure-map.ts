import { isUndef } from "@fimbul-works/hvat";
import { isComponent, isMarkerComment } from "../../component/type-guards.js";
import type { SeidrComponent } from "../../component/types.js";
import { getMarkerText } from "../../component/util/get-marker-comments.js";
import {
  TAG_COMMENT,
  TAG_COMPONENT_PREFIX,
  TAG_DETACHED_PREFIX,
  TAG_EXTERNAL_REF_PREFIX,
  TAG_TEXT,
} from "../../constants.js";
import { isCommentNode, isElementNode, isTextNode } from "../../dom/type-guards.js";
import { SeidrError } from "../../types.js";
import type { StructureMapTuple } from "./types.js";

/**
 * Shared render-pass lookup context for resolving cross-component projected children.
 */
export interface StructureMapContext {
  nodeOwner: Map<Node | SeidrComponent, { compBase62: string; comp: SeidrComponent; index: number }>;
  rootNodeToComponents: Map<Node, SeidrComponent[]>;
  indexMaps: Map<SeidrComponent, Map<Node | SeidrComponent, number>>;
}

/**
 * Collects all root physical nodes of a component.
 * @param {SeidrComponent} comp - Component to collect root nodes from
 * @returns {Node[]} Array of root DOM nodes
 */
function collectRootNodes(comp: SeidrComponent): Node[] {
  if (comp.nodes && comp.nodes.length > 0) {
    return comp.nodes;
  }
  return [];
}

/**
 * Assigns each trackable entry in `component.createdIndex` its 0-based tuple index.
 */
export function buildComponentIndexMap(component: SeidrComponent): Map<Node | SeidrComponent, number> {
  const indexMap = new Map<Node | SeidrComponent, number>();
  const createdIndex = component.createdIndex;
  if (!createdIndex || createdIndex.length === 0) {
    return indexMap;
  }

  let index = 0;
  for (const child of createdIndex) {
    if (isCommentNode(child) && isMarkerComment(child)) {
      continue;
    }
    indexMap.set(child, index++);
  }

  return indexMap;
}

/**
 * Builds a structure map for the given component.
 *
 * @param {SeidrComponent} component - The component to build the structure map for
 * @param {StructureMapContext} [context] - Optional render-pass context for cross-component child refs
 * @returns {StructureMapTuple[]} An array of tuples representing the structure of the component
 */
export function buildStructureMap(component: SeidrComponent, context?: StructureMapContext): StructureMapTuple[] {
  const createdIndex = component.createdIndex ?? [];
  const indexMap = context?.indexMaps.get(component) ?? buildComponentIndexMap(component);

  // Collect direct child components' root nodes first so immediate children take precedence over nested ones
  const localRootToComponent = new Map<Node, SeidrComponent>();
  for (const childComponent of component.children.values()) {
    for (const root of collectRootNodes(childComponent)) {
      localRootToComponent.set(root, childComponent);
    }
  }

  const isDescendant = (candidate: SeidrComponent): boolean => {
    let current = candidate.parent;
    while (current) {
      if (current === component) return true;
      current = current.parent;
    }
    return false;
  };

  const isAncestor = (candidate: SeidrComponent): boolean => {
    let current = component.parent;
    while (current) {
      if (current === candidate) return true;
      current = current.parent;
    }
    return false;
  };

  const resolveExternalRootComponent = (node: Node): SeidrComponent | undefined => {
    const owners = context?.rootNodeToComponents.get(node);
    if (!owners || owners.length === 0) {
      return undefined;
    }

    // If this component itself is in the chain (pass-through), resolve an earlier non-ancestor component it wraps
    const selfIdx = owners.indexOf(component);
    if (selfIdx > 0) {
      for (let i = selfIdx - 1; i >= 0; i--) {
        const candidate = owners[i];
        if (!isAncestor(candidate)) {
          return candidate;
        }
      }
      return undefined;
    }
    if (selfIdx === 0) {
      return undefined;
    }

    // Otherwise, for a host element rendering a projected node, pick the outermost wrapper that isn't a descendant
    for (let i = owners.length - 1; i >= 0; i--) {
      const candidate = owners[i];
      if (!isDescendant(candidate)) {
        return candidate;
      }
    }
    return undefined;
  };

  const formatExternalRef = (target: Node | SeidrComponent): string | undefined => {
    const owner = context?.nodeOwner.get(target);
    if (!owner || owner.comp === component || isDescendant(owner.comp)) {
      return undefined;
    }
    return `${TAG_EXTERNAL_REF_PREFIX}${owner.compBase62}:${owner.index}`;
  };

  const prefixDetached = (tag: string, detached: boolean): string => (detached ? `${TAG_DETACHED_PREFIX}${tag}` : tag);

  const tuples: StructureMapTuple[] = [];
  const seenChildComponents = new Set<SeidrComponent>();

  for (const child of createdIndex) {
    if (isCommentNode(child) && isMarkerComment(child)) {
      continue;
    }

    const detached =
      Boolean(context) && (isComponent(child) ? !context!.indexMaps.has(child) : !(child as Node).isConnected);

    if (isComponent(child)) {
      tuples.push([prefixDetached(`${TAG_COMPONENT_PREFIX}${getMarkerText(child)}`, detached)]);
    } else if (isElementNode(child)) {
      const tuple: StructureMapTuple = [prefixDetached(child.tagName.toLowerCase(), detached)];
      if (child.childNodes && child.childNodes.length > 0) {
        for (let i = 0; i < child.childNodes.length; i++) {
          const domChild = child.childNodes[i];

          const childComp = localRootToComponent.get(domChild) ?? resolveExternalRootComponent(domChild);

          if (childComp) {
            if (!seenChildComponents.has(childComp)) {
              seenChildComponents.add(childComp);
              const idx = indexMap.get(childComp);
              if (!isUndef(idx)) {
                tuple.push(idx);
              } else {
                const extRef = formatExternalRef(childComp);
                if (extRef) {
                  tuple.push(extRef);
                }
              }
            }
            continue;
          }

          if (isMarkerComment(domChild)) {
            continue;
          }

          const idx = indexMap.get(domChild as ChildNode);
          if (!isUndef(idx)) {
            tuple.push(idx);
            continue;
          }

          const extRef = formatExternalRef(domChild);
          if (extRef) {
            tuple.push(extRef);
          }
        }
      }
      tuples.push(tuple);
    } else if (isTextNode(child)) {
      tuples.push([prefixDetached(TAG_TEXT, detached)]);
    } else if (isCommentNode(child)) {
      const val = child.nodeValue || child.textContent || "";
      const tag = val.startsWith(TAG_COMMENT) ? `${TAG_COMMENT}:${val}` : TAG_COMMENT;
      tuples.push([prefixDetached(tag, detached)]);
    } else {
      throw new SeidrError("Unknown component child", { cause: child });
    }
  }

  // Pass-through components may return nodes or child components created by an ancestor as their own roots
  if (context && component.nodes && component.nodes.length > 0) {
    const emittedPassThroughRefs = new Set<string>();
    for (const rootNode of component.nodes) {
      if (isMarkerComment(rootNode) || indexMap.has(rootNode)) {
        continue;
      }

      const targetComp = resolveExternalRootComponent(rootNode) ?? localRootToComponent.get(rootNode);

      if (targetComp) {
        if (indexMap.has(targetComp) || seenChildComponents.has(targetComp)) {
          continue;
        }
        seenChildComponents.add(targetComp);
        const extRef = formatExternalRef(targetComp);
        if (extRef && !emittedPassThroughRefs.has(extRef)) {
          emittedPassThroughRefs.add(extRef);
          tuples.push([extRef]);
        }
        continue;
      }

      const extRef = formatExternalRef(rootNode);
      if (extRef && !emittedPassThroughRefs.has(extRef)) {
        emittedPassThroughRefs.add(extRef);
        tuples.push([extRef]);
      }
    }
  }

  return tuples;
}
