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
import type {
  FocusOutsideEvent,
  InteractOutsideEvent,
  PointerDownOutsideEvent,
} from "../hooks/use-interact-outside.js";
import type { PopperArrowProps, PopperElementRef, UsePopperOptions, UsePopperResult } from "../popper/types.js";
import type { DisclosureDataSet } from "../utils/dataset.js";
import type { OverlayPortalProps } from "../utils/portal.js";

export interface UsePopoverOptions extends Omit<UsePopperOptions, "id" | "anchorRef" | "contentRef"> {
  /** A unique id for the popover. */
  id?: ReactiveValue<string>;

  /** Controlled open state (`Value<boolean>`, `DerivedValue<boolean>`, or static boolean). */
  open?: ReactiveValue<boolean>;

  /** Initial open state when uncontrolled. Defaults to false. */
  defaultOpen?: boolean;

  /** Callback fired when the open state changes. */
  onOpenChange?: (open: boolean) => void;

  /**
   * Whether the popover behaves as a modal.
   * When true:
   * - Focus is trapped within the popover.
   * - Scrolling is prevented (unless overridden by `preventScroll`).
   * - Outside content is hidden from screen readers.
   * - `aria-modal="true"` is emitted on the content element.
   * Defaults to false.
   */
  modal?: ReactiveValue<boolean>;

  /** Whether body scrolling is prevented when open. Defaults to `modal`. */
  preventScroll?: ReactiveValue<boolean>;

  /** Force mount the popover elements regardless of open state. */
  forceMount?: ReactiveValue<boolean>;

  /** Whether to portal the floating content in Tier-1 `Popover`. Defaults to `true` when `portalTarget` is set, otherwise `false`. */
  portal?: boolean;

  /** DOM element to portal the floating content into. */
  portalTarget?: HTMLElement;

  /** Optional external anchor ref, observable, or getter. Defaults to `anchorRef` then `triggerRef`. */
  anchorRef?: PopperElementRef;
}

export interface UsePopoverResult {
  /** The popover instance ID. */
  id: ReactiveValue<string>;

  /** Registered ID of the mounted content element (`undefined` when unmounted). */
  contentId: ObservableValue<string | undefined>;

  /** Registered ID of the mounted title element (`undefined` when absent). */
  titleId: ObservableValue<string | undefined>;

  /** Registered ID of the mounted description element (`undefined` when absent). */
  descriptionId: ObservableValue<string | undefined>;

  /** Registers the active content element ID, returning an unregister cleanup function. */
  registerContentId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;

  /** Registers the active title element ID, returning an unregister cleanup function. */
  registerTitleId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;

  /** Registers the active description element ID, returning an unregister cleanup function. */
  registerDescriptionId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;

  /** Whether the popover is currently open. */
  isOpen: ObservableValue<boolean>;

  /** Updates the open state of the popover. */
  setIsOpen: (next: boolean | ((prev: boolean) => boolean)) => void;

  /** Shared semantic disclosure dataset (`dataExpanded`, `dataClosed`). */
  dataset: DisclosureDataSet;

  /** Whether the popover is modal. */
  isModal: ReactiveValue<boolean>;

  /** Whether to prevent scroll when open. */
  preventScroll: ReactiveValue<boolean>;

  /** Ref to the trigger element. */
  triggerRef: Ref<HTMLElement>;

  /** Ref to the anchor element. */
  anchorRef: Ref<HTMLElement>;

  /** Ref to the content element. */
  contentRef: Ref<HTMLElement>;

  /** Popper coordinator instance. */
  popper: UsePopperResult;

  /** Whether elements should be force mounted. */
  forceMount: ReactiveValue<boolean>;

  /** Target portal element if provided. */
  portalTarget?: HTMLElement;

  /** Opens the popover. */
  open: () => void;

  /** Closes the popover. */
  close: () => void;

  /** Toggles the open state of the popover. */
  toggle: () => void;
}

export interface PopoverRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UsePopoverResult;
  dataComponent?: string;
}

export type PopoverRootProps<T extends keyof SeidrElementTagNameMap = "div"> = PopoverRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof PopoverRootOptions<T>>;

export interface PopoverTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  as?: T;
  instance?: UsePopoverResult;
  dataComponent?: string;
  type?: "button" | "submit" | "reset";
  disabled?: ReactiveValue<boolean>;
}

export type PopoverTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = PopoverTriggerOptions<T> &
  Omit<SeidrElementProps<T>, keyof PopoverTriggerOptions<T>>;

export interface PopoverAnchorOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UsePopoverResult;
  dataComponent?: string;
}

export type PopoverAnchorProps<T extends keyof SeidrElementTagNameMap = "div"> = PopoverAnchorOptions<T> &
  Omit<SeidrElementProps<T>, keyof PopoverAnchorOptions<T>>;

export interface PopoverContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UsePopoverResult;
  dataComponent?: string;
  role?: "dialog" | "alertdialog";
  forceMount?: ReactiveValue<boolean>;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
  onFocusOutside?: (event: FocusOutsideEvent) => void;
  onInteractOutside?: (event: InteractOutsideEvent) => void;
}

export type PopoverContentProps<T extends keyof SeidrElementTagNameMap = "div"> = PopoverContentOptions<T> &
  Omit<SeidrElementProps<T>, keyof PopoverContentOptions<T>>;

export interface PopoverCloseButtonOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  as?: T;
  instance?: UsePopoverResult;
  dataComponent?: string;
  type?: "button" | "submit" | "reset";
}

export type PopoverCloseButtonProps<T extends keyof SeidrElementTagNameMap = "button"> = PopoverCloseButtonOptions<T> &
  Omit<SeidrElementProps<T>, keyof PopoverCloseButtonOptions<T>>;

export interface PopoverTitleOptions<T extends keyof SeidrElementTagNameMap = "h2"> {
  as?: T;
  instance?: UsePopoverResult;
  dataComponent?: string;
}

export type PopoverTitleProps<T extends keyof SeidrElementTagNameMap = "h2"> = PopoverTitleOptions<T> &
  Omit<SeidrElementProps<T>, keyof PopoverTitleOptions<T>>;

export interface PopoverDescriptionOptions<T extends keyof SeidrElementTagNameMap = "p"> {
  as?: T;
  instance?: UsePopoverResult;
  dataComponent?: string;
}

export type PopoverDescriptionProps<T extends keyof SeidrElementTagNameMap = "p"> = PopoverDescriptionOptions<T> &
  Omit<SeidrElementProps<T>, keyof PopoverDescriptionOptions<T>>;

export interface PopoverPortalProps extends OverlayPortalProps {
  /** Alias for `target` / `mount`. */
  portalTarget?: HTMLElement;
}

export interface PopoverInstance extends UsePopoverResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PopoverRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<PopoverTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Anchor: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PopoverAnchorProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PopoverContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  CloseButton: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<PopoverCloseButtonProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Title: <T extends keyof SeidrElementTagNameMap = "h2">(
    props?: Omit<PopoverTitleProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "p">(
    props?: Omit<PopoverDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Arrow: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PopperArrowProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Portal: (props?: PopoverPortalProps, children?: SeidrChild) => SeidrChild;
}

export interface PopoverOwnProps<T extends keyof SeidrElementTagNameMap = "div"> extends UsePopoverOptions {
  as?: T;
  dataComponent?: string;
  trigger?: SeidrChild;
  anchor?: SeidrChild;
  title?: SeidrChild;
  description?: SeidrChild;
  closeButton?: boolean | SeidrChild;
  content?: SeidrChild;
  showArrow?: boolean;
  portalProps?: PopoverPortalProps;
  rootProps?: Omit<PopoverRootProps<T>, "instance">;
  triggerProps?: Omit<PopoverTriggerProps<"button">, "instance">;
  anchorProps?: Omit<PopoverAnchorProps<"div">, "instance">;
  contentProps?: Omit<PopoverContentProps<"div">, "instance">;
  titleProps?: Omit<PopoverTitleProps<"h2">, "instance">;
  descriptionProps?: Omit<PopoverDescriptionProps<"p">, "instance">;
  closeButtonProps?: Omit<PopoverCloseButtonProps<"button">, "instance">;
  arrowProps?: Omit<PopperArrowProps<"div">, "instance">;
  children?: SeidrChild;
}

export type PopoverProps<T extends keyof SeidrElementTagNameMap = "div"> = PopoverOwnProps<T> &
  Omit<SeidrElementProps<T>, keyof PopoverOwnProps<T>>;
