import { type ReactiveValue, unwrapValue } from "@fimbul-works/seidr";

/**
 * Options for {@link composeEventHandlers}.
 */
export interface ComposeEventHandlersOptions {
  /** Skip calling the internal handler when `event.defaultPrevented` is true. */
  checkDefaultPrevented?: boolean;
}

/**
 * Composes an optional (possibly reactive) user event handler with an internal handler.
 * Calls the user handler first, then invokes the internal handler unless
 * `options.checkDefaultPrevented` is true and the event has `defaultPrevented`.
 *
 * @template E - DOM Event subtype
 * @param userHandler - Optional or reactive user event handler
 * @param internalHandler - Internal component event handler
 * @param options - Composition options
 * @returns Combined event handler
 */
export function composeEventHandlers<E extends Event>(
  userHandler: ReactiveValue<((event: E) => unknown) | undefined> | ((event: E) => unknown) | null | undefined,
  internalHandler: (event: E) => void,
  options?: ComposeEventHandlersOptions,
): (event: E) => void {
  const checkDefaultPrevented = options?.checkDefaultPrevented ?? false;

  return (event: E) => {
    const handler = unwrapValue(userHandler);
    handler?.(event);

    if (!checkDefaultPrevented || !event.defaultPrevented) {
      internalHandler(event);
    }
  };
}
