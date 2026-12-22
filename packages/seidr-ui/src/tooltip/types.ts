import type {
  CleanupFunction,
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { PointerDownOutsideEvent } from "../hooks/use-interact-outside.js";
import type { PopperArrowProps, UsePopperOptions, UsePopperResult } from "../popper/types.js";
import type { DisclosureDataSet } from "../utils/dataset.js";
import type { OverlayPortalProps } from "../utils/portal.js";

/** Configuration options for the headless `useTooltip` hook. */
export interface UseTooltipOptions extends Omit<UsePopperOptions, "anchorRef" | "contentRef"> {
  /** Unique identifier for the tooltip. */
  id?: string;

  /** Controlled open state of the tooltip. */
  open?: ReactiveValue<boolean>;

  /** Default open state for uncontrolled mode. */
  defaultOpen?: boolean;

  /** Event handler called when the open state of the tooltip changes. */
  onOpenChange?: (isOpen: boolean) => void;

  /** Whether the tooltip is disabled, independent of the trigger. */
  disabled?: ReactiveValue<boolean>;

  /**
   * Whether to open the tooltip only when the trigger receives keyboard focus.
   * By default (`false`), opens for both focus and hover.
   */
  triggerOnFocusOnly?: ReactiveValue<boolean>;

  /**
   * Duration in milliseconds from when the mouse enters the trigger until the tooltip opens.
   * @default 700
   */
  openDelay?: number;

  /**
   * Duration in milliseconds from when the mouse leaves the trigger or content until the tooltip closes.
   * @default 300
   */
  closeDelay?: number;

  /**
   * Duration in milliseconds during which moving to another tooltip skips `openDelay`.
   * @default 300
   */
  skipDelayDuration?: number;

  /** Whether to close the tooltip even if the cursor is inside the safe polygon between trigger and content. */
  ignoreSafeArea?: boolean;

  /** Whether to keep the tooltip content mounted when closed. */
  forceMount?: ReactiveValue<boolean>;

  /** Optional target element to portal the tooltip content into (e.g. `getDocument().body`). */
  portalTarget?: HTMLElement;
}

/** Return interface of `useTooltip`. */
export interface UseTooltipResult {
  /** Unique component ID. */
  id: string;

  /** Reactive ID of the mounted tooltip content element (undefined when unmounted). */
  contentId: ObservableValue<string | undefined>;

  /** Registers the mounted tooltip content element's ID and returns a cleanup function. */
  registerContentId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;

  /** Static or read-only reactive open state. */
  isOpen: ReactiveValue<boolean>;

  /** Semantic disclosure dataset attributes (`dataExpanded`, `dataClosed`). */
  dataset: DisclosureDataSet;

  /** Reactive or static disabled state for the tooltip popup (independent of the trigger). */
  isDisabled: ReactiveValue<boolean>;

  /** Reactive or static trigger-on-focus-only flag. */
  triggerOnFocusOnly: ReactiveValue<boolean>;

  /** Ref for the trigger element. */
  triggerRef: Ref<HTMLElement>;

  /** Ref for the floating content element. */
  contentRef: Ref<HTMLElement>;

  /** Headless Popper coordinator. */
  popper: UsePopperResult;

  /** Whether content should remain mounted when closed. */
  forceMount: ReactiveValue<boolean>;

  /** Optional default target element to portal the tooltip content into. */
  readonly portalTarget?: HTMLElement;

  /** Opens the tooltip (optionally bypassing `openDelay`). */
  openTooltip: (immediate?: boolean) => void;

  /** Hides the tooltip (optionally bypassing `closeDelay`). */
  hideTooltip: (immediate?: boolean) => void;

  /** Cancels any pending warmup/open timer. */
  cancelOpening: () => void;

  /** Cancels any pending close timer. */
  cancelClosing: () => void;

  /** Checks if a DOM node is inside the trigger or tooltip content. */
  isTargetOnTooltip: (target: Node | null) => boolean;
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface TooltipRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseTooltipResult;
  dataComponent?: string;
}

export type TooltipRootProps<T extends keyof SeidrElementTagNameMap = "div"> = TooltipRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof TooltipRootOptions<T>>;

export interface TooltipTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  as?: T;
  instance?: UseTooltipResult;
  dataComponent?: string;
  type?: "button" | "submit" | "reset";
  /** Disables the trigger element itself (independent of `tooltip.disabled`). */
  disabled?: ReactiveValue<boolean>;
}

export type TooltipTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = TooltipTriggerOptions<T> &
  Omit<SeidrElementProps<T>, keyof TooltipTriggerOptions<T>>;

export interface TooltipContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseTooltipResult;
  dataComponent?: string;
  /** Whether to keep the tooltip content mounted when closed. */
  forceMount?: ReactiveValue<boolean>;
  /** Event handler called when the Escape key is pressed. Can be prevented via `event.preventDefault()`. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Event handler called when a pointer down event occurs outside the tooltip. */
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
}

export type TooltipContentProps<T extends keyof SeidrElementTagNameMap = "div"> = TooltipContentOptions<T> &
  Omit<SeidrElementProps<T>, keyof TooltipContentOptions<T>>;

export type TooltipPortalProps = OverlayPortalProps;

export type TooltipArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = PopperArrowProps<T>;

// ---------------------------------------------------------------------------
// Tier 2 Coordinator Instance Interface
// ---------------------------------------------------------------------------

export interface TooltipInstance extends UseTooltipResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TooltipRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<TooltipTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Portal: (props?: TooltipPortalProps, children?: SeidrChild) => SeidrChild;

  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TooltipContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  Arrow: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TooltipArrowProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];
}

// ---------------------------------------------------------------------------
// Tier 1 All-in-One Component Props
// ---------------------------------------------------------------------------

export interface TooltipProps<T extends keyof SeidrElementTagNameMap = "div"> extends UseTooltipOptions {
  /** Polymorphic tag name for the root wrapper. Defaults to `"div"`. */
  as?: T;
  /** Trigger element or label content. */
  trigger?: SeidrChild;
  /** Tooltip body content (can also be passed as `children`). */
  content?: SeidrChild;
  /** Whether to render a PopperArrow inside the tooltip content. */
  showArrow?: boolean;
  /** Whether to portal the tooltip content. Defaults to `true` when `portalTarget` or `portalProps` target/mount is set. */
  portal?: boolean;
  /** Props forwarded to `Tooltip.Portal`. */
  portalProps?: TooltipPortalProps;
  /** Props forwarded to TooltipRoot. */
  rootProps?: Omit<TooltipRootProps<T>, "instance">;
  /** Props forwarded to TooltipTrigger. */
  triggerProps?: Omit<TooltipTriggerProps<"button">, "instance">;
  /** Props forwarded to TooltipContent. */
  contentProps?: Omit<TooltipContentProps<"div">, "instance">;
  /** Props forwarded to TooltipArrow. */
  arrowProps?: Omit<TooltipArrowProps<"div">, "instance">;
  /** Children rendered inside TooltipContent (when `content` is not provided). */
  children?: SeidrChild;
}
