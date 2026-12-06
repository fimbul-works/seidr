import { fastMix } from "@fimbul-works/hash";
import { isArray, isBool, isNullish, isNum, isPromLike, isStr } from "@fimbul-works/hvat";
import { TYPE_COMPONENT, TYPE_COMPONENT_FACTORY, TYPE_PROP } from "../constants.js";
import { createReactiveValueNodes } from "../dom/append-child.js";
import { $text } from "../dom/node/text.js";
import type { SeidrChild } from "../element/types.js";
import { isValue } from "../observable/type-guards.js";
import { getHydrationContext } from "../ssr/hydrate/hydration-context.js";
import { isHydrating } from "../ssr/hydrate/storage.js";
import { getSSRScope } from "../ssr/ssr-scope.js";
import type { CleanupFunction } from "../types.js";
import { defineValueProp } from "../util/define-prop.js";
import { isServer } from "../util/environment/is-server.js";
import { fastHash } from "../util/fast-hash.js";
import { getComponentRegitry } from "./component-registry.js";
import { getComponentScope, setComponentScope } from "./component-scope.js";
import { isComponent } from "./type-guards.js";
import type {
  BeforeUnmountFunction,
  OnMountedFunction,
  SeidrComponent,
  SeidrComponentFactory,
  SeidrComponentFactoryPureFunction,
  UnmountOptions,
} from "./types.js";
import { setComponentNodes } from "./util/set-component-nodes.js";
import { unsetComponentNodes } from "./util/unset-component-nodes.js";

/**
 * Creates a component with automatic lifecycle and resource management.
 *
 * @template P - Props object type (optional)
 *
 * @param {SeidrComponentFactoryPureFunction<P>} factory - Function that accepts props and creates the component element
 * @param {string} name - The name of the component
 * @returns {SeidrComponentFactory<P>} A function that accepts props and returns a Component instance
 */
export function createComponent<P = void>(
  factory: SeidrComponentFactoryPureFunction<P>,
  name: string = "Component",
): SeidrComponentFactory<P> {
  const componentFactory = ((props: P, identifier?: unknown) => {
    const parentComponent = getComponentScope();
    const registry = getComponentRegitry();

    // Determine unique ID scoped to parent component so extra/missing descendants don't drift sibling IDs
    const idSet = new Set(registry.values().map((c) => c.id));
    const seed = parentComponent ? parentComponent.id : 0;
    let idCounter = isNullish(identifier) ? (parentComponent ? parentComponent.nextChildId : idSet.size) : 0;
    let id = !isNullish(identifier) ? fastHash(identifier, seed) : fastHash(idCounter, seed);
    while (idSet.has(id)) {
      id = fastMix(++idCounter, id) >>> 0;
    }

    // Component mounted and exit teardown status
    let isMounted: boolean = false;
    let isUnmounting: boolean = false;
    let isFinalized: boolean = false;
    let unmountPromise: Promise<void> | null = null;
    let abortController: AbortController | null = null;

    // Child components
    const children = new Set<SeidrComponent>();

    // Lifecycle callbacks
    const componentMountedFns: OnMountedFunction[] = [];
    const componentBeforeUnmountFns: BeforeUnmountFunction[] = [];
    const componentUnmountedFns: CleanupFunction[] = [];

    // Running counters for Value and child component IDs
    let valueIdCounter = 1;
    let childIdCounter = 0;

    // Create component instance
    const currentComponent = {
      get [TYPE_PROP]() {
        return TYPE_COMPONENT as typeof TYPE_COMPONENT;
      },
      get id() {
        return id;
      },
      get name() {
        return name;
      },
      get isMounted() {
        return isMounted;
      },
      get isUnmounting() {
        return isUnmounting;
      },
      nodes: [],
      get children() {
        return children;
      },
      addChild: (child: SeidrComponent) => {
        if (child.parent && child.parent !== currentComponent) {
          child.parent.removeChild(child);
        }
        children.add(child);
        child.parent = currentComponent;
        if (isMounted && (child.nodes.length === 0 || child.nodes.some((n) => n.isConnected))) {
          child.mount();
        }
        if (isServer()) {
          currentComponent.trackChild?.(child);
        }
      },
      removeChild: (child: SeidrComponent) => {
        child.parent = null;
        children.delete(child);
        if (isServer()) {
          currentComponent.untrackChild?.(child);
        }
      },
      parent: parentComponent,
      mount() {
        if (isMounted) {
          return;
        }
        isMounted = true;
        registry.add(currentComponent);

        // Set current component as active
        const prev = getComponentScope();
        setComponentScope(currentComponent);

        // Trigger onMounted callbacks on client-side
        componentMountedFns.forEach((fn) => fn());

        // Restore cursor
        setComponentScope(prev);

        children.forEach((child) => child.mount());
      },
      onMounted: (fn: OnMountedFunction) => componentMountedFns.push(fn),
      onBeforeUnmount: (fn: BeforeUnmountFunction) => !isServer() && componentBeforeUnmountFns.push(fn),
      onUnmounted: (fn: CleanupFunction) => componentUnmountedFns.push(fn),
      startExit(promises: PromiseLike<unknown>[]): void {
        if (isFinalized) {
          return;
        }

        if (isUnmounting) {
          if (unmountPromise) {
            promises.push(unmountPromise);
          }
          return;
        }

        isUnmounting = true;

        if (!isServer() && componentBeforeUnmountFns.length > 0) {
          abortController = new AbortController();
          const prev = getComponentScope();
          setComponentScope(currentComponent);
          try {
            componentBeforeUnmountFns.forEach((fn) => {
              try {
                const res = fn(abortController!.signal);
                if (isPromLike(res)) {
                  promises.push(res);
                }
              } catch (err) {
                if (process.env.NODE_ENV !== "production") {
                  console.error("[seidr] Error in onBeforeUnmount callback:", err);
                }
              }
            });
          } finally {
            setComponentScope(prev);
          }
        }

        children.forEach((child) => child.startExit(promises));
      },
      finalizeUnmount(abort: boolean = false): void {
        if (isFinalized) {
          return;
        }

        if (abort && abortController) {
          abortController.abort();
          abortController = null;
        }

        isFinalized = true;
        isUnmounting = false;
        unmountPromise = null;

        if (isServer()) {
          getSSRScope()?.unregisterComponent(currentComponent);
          if (isArray(currentComponent.createdIndex)) {
            currentComponent.createdIndex.length = 0;
          }
          currentComponent.parent?.untrackChild?.(currentComponent);
        }

        if (!process.env.SEIDR_DISABLE_SSR && isHydrating()) {
          getHydrationContext()?.removeComponent(currentComponent);
        }

        registry.delete(currentComponent);
        currentComponent.parent?.removeChild(currentComponent);

        // Set current component as active
        const prev = getComponentScope();
        setComponentScope(currentComponent);
        try {
          componentUnmountedFns.forEach((fn) => fn());
        } finally {
          setComponentScope(prev);
        }

        children.forEach((child) => child.finalizeUnmount(abort));

        unsetComponentNodes(currentComponent);
        isMounted = false;
      },
      unmount(options?: UnmountOptions): void | Promise<void> {
        if (isFinalized) {
          return;
        }

        if (options?.force || isServer()) {
          currentComponent.finalizeUnmount(true);
          return;
        }

        if (isUnmounting) {
          return unmountPromise ?? undefined;
        }

        const promises: PromiseLike<unknown>[] = [];
        currentComponent.startExit(promises);

        if (promises.length === 0) {
          currentComponent.finalizeUnmount(false);
          return;
        }

        unmountPromise = Promise.allSettled(promises).then(() => currentComponent.finalizeUnmount(false));
        return unmountPromise;
      },
      get nextValueId() {
        return valueIdCounter++;
      },
      get nextChildId() {
        return ++childIdCounter;
      },
    } as unknown as SeidrComponent;

    // Add SSR child tracking functionality
    if (isServer()) {
      currentComponent.createdIndex = [];
      currentComponent.childCreatedIndex = new Map<Node | SeidrComponent, string>();

      currentComponent.trackChild = (child: ChildNode | SeidrComponent) =>
        isServer() && currentComponent.createdIndex.indexOf(child) === -1 && currentComponent.createdIndex.push(child);

      currentComponent.untrackChild = (child: ChildNode | SeidrComponent) => {
        if (isServer()) {
          const index = currentComponent.createdIndex.indexOf(child);
          if (index !== -1) {
            currentComponent.createdIndex.splice(index, 1);
          }
        }
      };
    }

    // Add to component registry
    registry.add(currentComponent);

    // Set active component scope
    setComponentScope(currentComponent);

    if (!process.env.SEIDR_DISABLE_SSR) {
      if (isServer()) {
        getSSRScope()?.registerComponent(currentComponent);
      } else if (isHydrating()) {
        getHydrationContext()?.pushComponent(currentComponent);
      }
    }

    try {
      const childToNodes = (item: SeidrChild): ChildNode[] => {
        if (isNullish(item) || isBool(item)) {
          return [];
        }
        if (isStr(item) || isNum(item)) {
          return [$text(item)];
        } else if (isValue(item)) {
          return createReactiveValueNodes(item, (cleanup) => componentUnmountedFns.push(cleanup));
        } else if (isComponent(item)) {
          currentComponent.addChild(item);
          return item.nodes;
        }
        return [item as ChildNode];
      };

      // Execute component factory function and process results
      const result = factory(props);
      const nodes = (isArray(result) ? result : [result]).filter(Boolean).flatMap(childToNodes);
      setComponentNodes(currentComponent, nodes);
    } finally {
      setComponentScope(parentComponent);
      if (!process.env.SEIDR_DISABLE_SSR && isHydrating()) {
        getHydrationContext()?.popComponent();
      }
    }

    if (parentComponent) {
      parentComponent.addChild(currentComponent);
    }

    return currentComponent;
  }) as SeidrComponentFactory<P>;

  defineValueProp(componentFactory, TYPE_PROP, TYPE_COMPONENT_FACTORY);
  defineValueProp(componentFactory, "name", name);

  return componentFactory;
}
