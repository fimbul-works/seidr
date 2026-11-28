import { getDocument, type SeidrChild, Portal as SeidrPortal } from "@fimbul-works/seidr";

/**
 * Props accepted by an overlay `Portal` helper.
 */
export interface OverlayPortalProps {
  /** Target DOM element to portal into (Kobalte-compatible alias for `target`). */
  mount?: HTMLElement;
  /** Target DOM element to portal into. */
  target?: HTMLElement;
  /** When `false`, renders children inline without portaling. @default true */
  portal?: boolean;
  /** Optional children passed via props instead of the second argument. */
  children?: SeidrChild;
}

/**
 * Configuration options for {@link createOverlayPortal}.
 */
export interface CreateOverlayPortalOptions {
  /** Default portal target element used when neither `props.mount` nor `props.target` is provided. */
  defaultTarget?: HTMLElement;
  /** Default portaling toggle (`false` disables portaling unless overridden on props). @default true */
  defaultPortal?: boolean;
  /** Debug name passed to Seidr Core's `Portal` component. @default "OverlayPortal" */
  name?: string;
}

/**
 * Option A Overlay `Portal` helper function signature.
 */
export type OverlayPortalHelper = (props?: OverlayPortalProps, children?: SeidrChild) => SeidrChild;

/**
 * Creates a clean Option A overlay `Portal` helper backed by Seidr Core's `Portal`
 * (which already skips SSR via `isServer()`).
 *
 * - Target resolves as `props.mount ?? props.target ?? defaultTarget ?? getDocument().body`.
 * - Never mutates coordinator state (`portalTarget`) and never double-portals or double-wraps `Show`.
 */
export function createOverlayPortal(options: CreateOverlayPortalOptions = {}): OverlayPortalHelper {
  const { defaultTarget, defaultPortal = true, name = "OverlayPortal" } = options;

  return (props: OverlayPortalProps = {}, childrenArg?: SeidrChild): SeidrChild => {
    const content = childrenArg !== undefined ? childrenArg : props.children;
    const shouldPortal = props.portal ?? defaultPortal;

    if (!shouldPortal) {
      return content ?? null;
    }

    const target = props.mount ?? props.target ?? defaultTarget ?? getDocument().body;
    return SeidrPortal(target, () => content ?? null, name);
  };
}
