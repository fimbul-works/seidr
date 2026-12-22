import { type CleanupFunction, getAppState } from "@fimbul-works/seidr";

const LAYER_STACK_KEY = "seidr-ui.layer:stack";

interface LayerStackState {
  layers: Element[];
  handledEvents: WeakSet<Event>;
}

const getLayerStackState = (): LayerStackState =>
  getAppState().getData<LayerStackState>(LAYER_STACK_KEY, {
    layers: [],
    handledEvents: new WeakSet<Event>(),
  });

/**
 * Registers an overlay/dialog layer node on the active `AppState` dismissable layer stack.
 * Returns an idempotent cleanup function that removes the node from the stack.
 */
export function registerLayer(node: Element): CleanupFunction {
  const state = getLayerStackState();
  state.layers = state.layers.filter((entry) => entry !== node);
  state.layers.push(node);

  let removed = false;
  return () => {
    if (removed) return;
    removed = true;
    const current = getLayerStackState();
    current.layers = current.layers.filter((entry) => entry !== node);
  };
}

/**
 * Returns `true` when `node` is the topmost registered layer on the active `AppState` stack
 * (or when no layers are currently registered).
 */
export function isTopMostLayer(node: Element | null | undefined): boolean {
  if (!node) return false;
  const { layers } = getLayerStackState();
  if (layers.length === 0) return true;
  return layers[layers.length - 1] === node;
}

/**
 * Returns `true` when `target` is contained within any layer stacked above `node`.
 */
export function isLayerAbove(node: Element | null | undefined, target: Element): boolean {
  if (!node) return false;
  const { layers } = getLayerStackState();
  const idx = layers.indexOf(node);
  if (idx === -1) return false;
  for (let i = idx + 1; i < layers.length; i++) {
    if (layers[i].contains(target)) {
      return true;
    }
  }
  return false;
}

/**
 * Returns `true` if `event` has already been handled by a higher layer.
 */
export function isLayerEventHandled(event: Event): boolean {
  return getLayerStackState().handledEvents.has(event);
}

/**
 * Marks `event` as handled by the topmost layer so lower layers ignore it.
 */
export function markLayerEventHandled(event: Event): void {
  getLayerStackState().handledEvents.add(event);
}
