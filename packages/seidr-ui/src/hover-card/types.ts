import type {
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

/** Configuration options for the headless `useHoverCard` hook. */
export interface UseHoverCardOptions extends Omit<UsePopperOptions, "anchorRef" | "contentRef"> {
  /** Unique identifier for the hover card. */
  id?: string;

  /** Controlled open state of the hover card. */
  open?: ReactiveValue<boolean>;

  /** Default open state for uncontrolled mode. */
  defaultOpen?: boolean;

  /** Event handler called when the open state of the hover card changes. */
  onOpenChange?: (isOpen: boolean) => void;

  /**
   * Duration in milliseconds from when the mouse enters the trigger until the hover card opens.
   * @default 700
   */
  openDelay?: number;

  /**
   * Duration in milliseconds from when the mouse leaves the trigger or content until the hover card closes.
   * @default 300
   */
  closeDelay?: number;

  /** Whether to close the hover card even if the cursor is inside the safe polygon between trigger and content. */
  ignoreSafeArea?: boolean;

  /** Whether to keep the hover card content mounted when closed. */
  forceMount?: ReactiveValue<boolean>;

  /** Optional target element to portal the hover card content into (e.g. `getDocument().body`). */
  portalTarget?: HTMLElement;
}

/** Return interface of `useHoverCard`. */
export interface UseHoverCardResult {
  /** Unique component ID. */
  id: string;

  /** Reactive open state. */
  isOpen: ObservableValue<boolean>;

  /** Semantic disclosure dataset attributes (`dataExpanded`, `dataClosed`). */
  dataset: DisclosureDataSet;

  /** Ref for the trigger element. */
  triggerRef: Ref<HTMLElement>;

  /** Ref for the floating content element. */
  contentRef: Ref<HTMLElement>;

  /** Headless Popper coordinator. */
  popper: UsePopperResult;

  /** Whether content should remain mounted when closed. */
  forceMount?: ReactiveValue<boolean>;

  /** Optional default target element to portal the hover card content into. */
  readonly portalTarget?: HTMLElement;

  /** Opens the hover card after `openDelay`. */
  openWithDelay: () => void;

  /** Closes the hover card after `closeDelay`. */
  closeWithDelay: () => void;

  /** Cancels any pending open timer. */
  cancelOpening: () => void;

  /** Cancels any pending close timer. */
  cancelClosing: () => void;

  /** Immediately opens the hover card. */
  open: () => void;

  /** Immediately closes the hover card. */
  close: () => void;

  /** Checks if a DOM node is inside the trigger or hover card content. */
  isTargetOnHoverCard: (target: Node | null) => boolean;
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface HoverCardRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseHoverCardResult;
  dataComponent?: string;
}

export type HoverCardRootProps<T extends keyof SeidrElementTagNameMap = "div"> = HoverCardRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof HoverCardRootOptions<T>>;

export interface HoverCardTriggerOptions<T extends keyof SeidrElementTagNameMap = "a"> {
  as?: T;
  instance?: UseHoverCardResult;
  dataComponent?: string;
  href?: ReactiveValue<string>;
  target?: ReactiveValue<string>;
  rel?: ReactiveValue<string>;
  disabled?: ReactiveValue<boolean>;
}

export type HoverCardTriggerProps<T extends keyof SeidrElementTagNameMap = "a"> = HoverCardTriggerOptions<T> &
  Omit<SeidrElementProps<T>, keyof HoverCardTriggerOptions<T>>;

export interface HoverCardContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseHoverCardResult;
  dataComponent?: string;
  /** Keep content mounted in the DOM when closed (e.g. for CSS transitions). */
  forceMount?: ReactiveValue<boolean>;
  /** Event handler called when the Escape key is pressed. Can be prevented via `event.preventDefault()`. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Event handler called when a pointer down event occurs outside the hover card. */
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
  /** Event handler called when focus enters the hover card content or any descendant. */
  onfocusin?: (event: FocusEvent) => void;
  /** Event handler called when focus leaves the hover card content or any descendant. */
  onfocusout?: (event: FocusEvent) => void;
}

export type HoverCardContentProps<T extends keyof SeidrElementTagNameMap = "div"> = HoverCardContentOptions<T> &
  Omit<SeidrElementProps<T>, keyof HoverCardContentOptions<T>>;

export type HoverCardPortalProps = OverlayPortalProps;

export type HoverCardArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<PopperArrowProps<T>, "instance">;

// ---------------------------------------------------------------------------
// Tier 2 Coordinator Instance Interface
// ---------------------------------------------------------------------------

export interface HoverCardInstance extends UseHoverCardResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<HoverCardRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Trigger: <T extends keyof SeidrElementTagNameMap = "a">(
    props?: Omit<HoverCardTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Portal: (props?: HoverCardPortalProps, children?: SeidrChild) => SeidrChild;

  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<HoverCardContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  Arrow: <T extends keyof SeidrElementTagNameMap = "div">(props?: HoverCardArrowProps<T>) => SeidrElementTagNameMap[T];
}

// ---------------------------------------------------------------------------
// Tier 1 All-in-One Component Props
// ---------------------------------------------------------------------------

export interface HoverCardProps<T extends keyof SeidrElementTagNameMap = "div"> extends UseHoverCardOptions {
  /** Polymorphic tag name for the root wrapper. Defaults to `"div"`. */
  as?: T;
  /** Trigger element or label content. */
  trigger?: SeidrChild;
  /** Optional href for the trigger link. */
  href?: ReactiveValue<string>;
  /** Optional target for the trigger link. */
  target?: ReactiveValue<string>;
  /** Optional rel for the trigger link. */
  rel?: ReactiveValue<string>;
  /** Whether the trigger is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** HoverCard body content (can also be passed as `children`). */
  content?: SeidrChild;
  /** Whether to render a PopperArrow inside the hover card content. */
  showArrow?: boolean;
  /** When `true`, portals floating content via `instance.Portal`. Defaults to `true` if `portalTarget` is provided, otherwise `false`. */
  portal?: boolean;
  /** Extra props forwarded to `instance.Portal` when portaling is active. */
  portalProps?: HoverCardPortalProps;
  /** Props forwarded to HoverCardRoot. */
  rootProps?: Omit<HoverCardRootProps<T>, "instance">;
  /** Props forwarded to HoverCardTrigger. */
  triggerProps?: Omit<HoverCardTriggerProps<"a">, "instance">;
  /** Props forwarded to HoverCardContent. */
  contentProps?: Omit<HoverCardContentProps<"div">, "instance">;
  /** Props forwarded to HoverCardArrow. */
  arrowProps?: HoverCardArrowProps<"div">;
  /** Children rendered inside HoverCardContent (when `content` is not provided). */
  children?: SeidrChild;
}
