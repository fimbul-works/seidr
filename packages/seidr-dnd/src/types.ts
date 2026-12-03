import type { SeidrComponent, Value } from "@fimbul-works/seidr";

/** A viewport position or pointer displacement, in CSS pixels. */
export interface Point {
  x: number;
  y: number;
}

/** Geometry for projecting an incoming item into a vertical list. */
export interface VerticalInsertionOptions {
  /** Element whose border box accepts the drop, including when the list is empty. */
  zone: HTMLElement;
  /** In-flow list container. Its own padding is temporarily increased to reserve space. */
  list: HTMLElement;
  /** Direct, top-to-bottom list rows measured before applying the preview. */
  rows: readonly HTMLElement[];
  /** Height of the incoming row in CSS pixels. */
  height: number;
}

/** A temporary insertion projection. Indices run from zero through the row count. */
export interface VerticalInsertion {
  /**
   * Select the insertion index by comparing the pointer with the resting row midpoints.
   * @param point - Position in viewport CSS pixels.
   * @returns An index through the row count, or null outside the drop zone.
   */
  target: (point: Point) => number | null;
  /**
   * Open a gap at the given index, or reset the projection with null.
   * @param index - Zero-based insertion index or null to reset.
   * @returns Nothing.
   */
  preview: (index: number | null) => void;
  /**
   * Restore the original inline styles. Call this on every drag outcome.
   * @returns Nothing.
   */
  clear: () => void;
}

/** Options shared by vertical and horizontal reorder projections. */
export interface SortOptions {
  /** Leave the source in its resting slot when a separate pointer overlay is used. */
  overlay?: boolean;
  /** Optional hit area around the items, such as a lane containing the list. */
  dropZone?: HTMLElement;
}

/** A temporary reorder projection over the items measured at drag start. */
export interface SortProjection {
  /**
   * Select the nearest resting item index within the drop zone.
   * @param point - Position in viewport CSS pixels.
   * @returns The nearest index, or null when the list is empty or the pointer is outside the drop zone.
   */
  target: (point: Point) => number | null;
  /**
   * Apply the pointer delta along the sort axis and shift neighboring items toward the source slot.
   * @param delta - Signed pointer displacement along the sort axis in CSS pixels.
   * @param to - Proposed final index or null to reset the other items.
   * @returns Nothing.
   */
  preview: (delta: number, to: number | null) => void;
  /**
   * Restore original inline translations. Call this on every drag outcome.
   * @returns Nothing.
   */
  clear: () => void;
}

/** Options for a vertical reorder projection. */
export type VerticalSortOptions = SortOptions;
/** A reorder projection whose preview receives the vertical pointer delta. */
export type VerticalSort = SortProjection;
/** Options for a horizontal reorder projection. */
export type HorizontalSortOptions = SortOptions;
/** A reorder projection whose preview receives the horizontal pointer delta. */
export type HorizontalSort = SortProjection;

/** Terminal status and resolved target for a pointer gesture. */
export type PointerDragOutcome<Target> =
  | { status: "dropped"; target: Target }
  | { status: "missed"; target: null }
  | { status: "cancelled"; target: null };

/** The final position and outcome of a pointer gesture. */
export type PointerDragResult<Target> = {
  /** Last known pointer position in viewport coordinates. */
  point: Point;
  /** Displacement from the initial pointer-down position. */
  delta: Point;
} & PointerDragOutcome<Target>;

/** A visual preview positioned at the source's initial grab offset. */
export interface PointerDragOverlay {
  /** The attached element whose initial rectangle anchors and sizes the preview. */
  source: HTMLElement;
  /**
   * Create a detached visual element. Defaults to a snapshot clone of the source.
   * @returns The element to mount inside the overlay wrapper.
   * @throws Errors from the renderer propagate to the caller of start.
   */
  render?: () => HTMLElement;
}

/** Callbacks and presentation for one pointer gesture. */
export interface PointerDragOptions<Target> {
  /**
   * Resolve the eligible target at a viewport point. Called again on pointer release.
   * @param point - Current viewport pointer position.
   * @returns The eligible target, or null when there is none.
   */
  target: (point: Point) => Target | null;
  /**
   * Update hover and projected layout on pointer moves and scrolling.
   * @param delta - Pointer displacement from the origin in CSS pixels.
   * @param target - Current resolved target, or null outside any eligible target.
   * @returns Nothing.
   */
  move?: (delta: Point, target: Target | null) => void;
  /** Optional fixed-position preview. The caller controls styling of the in-flow source. */
  overlay?: PointerDragOverlay;
  /**
   * Clear application preview state after internal teardown and before committing data.
   * @returns Nothing.
   */
  end?: () => void;
  /**
   * Commit the selected target on a valid release. Runs before onFinish.
   * @param target - Target resolved at pointer release.
   * @returns Nothing.
   */
  drop?: (target: Target) => void;
  /**
   * Receive the final result once, after cleanup and the optional drop callback.
   * To commit here, check for "dropped" and resolve stable item keys against current application data.
   * @param result - Final pointer position, displacement, and outcome.
   * @returns Nothing.
   */
  onFinish?: (result: PointerDragResult<Target>) => void;
}

export interface PointerDrag {
  /**
   * Start tracking the primary button.
   * @param event - Pointer-down event used to establish the pointer ID and origin.
   * @param handle - Attached element that receives pointer capture.
   * @param options - Target resolver, lifecycle callbacks, and optional overlay.
   * @returns True when tracking starts, or false if busy or given a non-primary button.
   * @throws A DOMException when pointer capture fails or an error from overlay creation.
   */
  start: <Target>(event: PointerEvent, handle: HTMLElement, options: PointerDragOptions<Target>) => boolean;
  /**
   * Cancel the current gesture. Call this from the owning view’s unmount callback.
   * @returns Nothing.
   * @throws Propagates errors from pointer capture release or finish callbacks.
   */
  cancel: () => void;
}

/** Move a live, single-root component between participating Seidr Lists. */
export interface ListTransfer<T, Key extends string | number> {
  /**
   * Render a row host inside a List item scope.
   * @param value - Current item value supplied by List.
   * @param renderHost - Create the host and render the supplied child when present.
   * @returns The row host element.
   * @throws SeidrError if the owning scope is missing or the key is already registered outside a move.
   * @throws Propagates errors from the key function or render callbacks.
   */
  slot: (value: Value<T>, renderHost: (child?: SeidrComponent) => HTMLElement) => HTMLElement;
  /**
   * Move the current item with this key into a different mounted List.
   * @param key - Stable key of the mounted item.
   * @param source - Writable value for the source List.
   * @param destination - Writable value for the receiving List.
   * @param index - Zero-based insertion index, defaulting to append.
   * @returns True on commit, or false when the move is invalid or adoption fails.
   * @throws Propagates errors from the key function or synchronous application updates.
   */
  move: (key: Key, source: Value<T[]>, destination: Value<T[]>, index?: number) => boolean;
}
