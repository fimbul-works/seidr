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
import type { DisclosureDataSet } from "../utils/dataset.js";
import type { OverlayPortalProps } from "../utils/portal.js";

export interface UseDialogProps {
  /** Explicit identifier for the dialog instance. Defaults to auto-generated ID. */
  id?: ReactiveValue<string>;
  /** Whether the dialog is initially open in uncontrolled mode. Defaults to false. */
  defaultOpen?: boolean;
  /** Controlled open state (`Value<boolean>`, `DerivedValue<boolean>`, or static boolean). */
  open?: ReactiveValue<boolean>;
  /** Callback invoked when the open state changes. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Whether the dialog is modal. Traps focus and locks page scrolling. Defaults to true. */
  isModal?: ReactiveValue<boolean>;
  /** Whether clicking outside the dialog content closes it. Defaults to true. */
  closeOnOutsideClick?: ReactiveValue<boolean>;
  /** Whether pressing Escape closes the dialog. Defaults to true. */
  closeOnEscapeKeyDown?: ReactiveValue<boolean>;
  /** Whether body scrolling is prevented while open. Defaults to `isModal`. */
  preventScroll?: ReactiveValue<boolean>;
  /** Whether to portal the overlay and content. Defaults to true. */
  portal?: boolean;
  /** Target element to portal the overlay and content into. Defaults to document.body. */
  portalTarget?: HTMLElement;
}

export interface UseDialogResult {
  /** Unique identifier of this dialog instance. */
  id: ReactiveValue<string>;
  /** Static or read-only observable indicating whether the dialog is currently open. */
  isOpen: ReactiveValue<boolean>;
  /** Updates the open state of the dialog. */
  setIsOpen: (next: boolean | ((prev: boolean) => boolean)) => void;
  /** Shared semantic disclosure dataset (`dataExpanded`, `dataClosed`). */
  dataset: DisclosureDataSet;
  /** Whether the dialog operates in modal mode. */
  isModal: ReactiveValue<boolean>;
  /** Whether clicking outside the dialog content closes it. */
  closeOnOutsideClick: ReactiveValue<boolean>;
  /** Whether pressing Escape closes the dialog. */
  closeOnEscapeKeyDown: ReactiveValue<boolean>;
  /** Whether body scroll locking is enabled while the dialog is open. */
  preventScroll: ReactiveValue<boolean>;
  /** Whether portaling is enabled. */
  portal: boolean;
  /** Target container element for portaled overlay and content. */
  portalTarget?: HTMLElement;
  /** Registered ID for the mounted dialog content element (`undefined` when unmounted). */
  contentId: ObservableValue<string | undefined>;
  /** Registered ID for the mounted dialog title element (`undefined` when absent). */
  titleId: ObservableValue<string | undefined>;
  /** Registered ID for the mounted dialog description element (`undefined` when absent). */
  descriptionId: ObservableValue<string | undefined>;
  /** Registers the active content element ID, returning an unregister cleanup function. */
  registerContentId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;
  /** Registers the active title element ID, returning an unregister cleanup function. */
  registerTitleId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;
  /** Registers the active description element ID, returning an unregister cleanup function. */
  registerDescriptionId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;
  /** Reference to the trigger button/element. */
  triggerRef: Ref<HTMLElement>;
  /** Reference to the overlay backdrop element. */
  overlayRef: Ref<HTMLElement>;
  /** Reference to the dialog content element. */
  contentRef: Ref<HTMLElement>;
  /** Opens the dialog. */
  open: () => void;
  /** Closes the dialog. */
  close: () => void;
  /** Toggles the open state of the dialog. */
  toggle: () => void;
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface DialogRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseDialogResult;
  dataComponent?: string;
}

export type DialogRootProps<T extends keyof SeidrElementTagNameMap = "div"> = DialogRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof DialogRootOptions<T>>;

export interface DialogTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  as?: T;
  instance?: UseDialogResult;
  dataComponent?: string;
  type?: "button" | "submit" | "reset";
  disabled?: ReactiveValue<boolean>;
}

export type DialogTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = DialogTriggerOptions<T> &
  Omit<SeidrElementProps<T>, keyof DialogTriggerOptions<T>>;

export interface DialogOverlayOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseDialogResult;
  dataComponent?: string;
}

export type DialogOverlayProps<T extends keyof SeidrElementTagNameMap = "div"> = DialogOverlayOptions<T> &
  Omit<SeidrElementProps<T>, keyof DialogOverlayOptions<T>>;

export interface DialogContentRenderProps extends UseDialogResult {
  /** Closes/dismisses the dialog (alias for `close`). */
  closeDialog: () => void;
}

export type DialogContentRenderFn = (props: DialogContentRenderProps) => SeidrChild;

export interface DialogRenderContentProps extends DialogInstance {
  /** Closes/dismisses the dialog (alias for `close`). */
  closeDialog: () => void;
}

export type DialogRenderContent = (props: DialogRenderContentProps) => SeidrChild;

export interface DialogContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseDialogResult;
  dataComponent?: string;
  role?: "dialog" | "alertdialog";
  /** Optional lazy factory evaluated when the dialog opens, receiving the coordinator and `closeDialog`. */
  renderContent?: DialogContentRenderFn;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
  onFocusOutside?: (event: FocusOutsideEvent) => void;
  onInteractOutside?: (event: InteractOutsideEvent) => void;
}

export type DialogContentProps<T extends keyof SeidrElementTagNameMap = "div"> = DialogContentOptions<T> &
  Omit<SeidrElementProps<T>, keyof DialogContentOptions<T>>;

export interface DialogCloseButtonOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  as?: T;
  instance?: UseDialogResult;
  dataComponent?: string;
  type?: "button" | "submit" | "reset";
}

export type DialogCloseButtonProps<T extends keyof SeidrElementTagNameMap = "button"> = DialogCloseButtonOptions<T> &
  Omit<SeidrElementProps<T>, keyof DialogCloseButtonOptions<T>>;

export interface DialogTitleOptions<T extends keyof SeidrElementTagNameMap = "h2"> {
  as?: T;
  instance?: UseDialogResult;
  dataComponent?: string;
}

export type DialogTitleProps<T extends keyof SeidrElementTagNameMap = "h2"> = DialogTitleOptions<T> &
  Omit<SeidrElementProps<T>, keyof DialogTitleOptions<T>>;

export interface DialogDescriptionOptions<T extends keyof SeidrElementTagNameMap = "p"> {
  as?: T;
  instance?: UseDialogResult;
  dataComponent?: string;
}

export type DialogDescriptionProps<T extends keyof SeidrElementTagNameMap = "p"> = DialogDescriptionOptions<T> &
  Omit<SeidrElementProps<T>, keyof DialogDescriptionOptions<T>>;

export interface DialogPortalProps extends OverlayPortalProps {}

export interface DialogInstance extends UseDialogResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DialogRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<DialogTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Overlay: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DialogOverlayProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DialogContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  CloseButton: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<DialogCloseButtonProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Title: <T extends keyof SeidrElementTagNameMap = "h2">(
    props?: Omit<DialogTitleProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "p">(
    props?: Omit<DialogDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Portal: (props?: DialogPortalProps, children?: SeidrChild) => SeidrChild;
}

// ---------------------------------------------------------------------------
// Tier 1 All-in-One Dialog Props
// ---------------------------------------------------------------------------

export interface DialogOwnProps<
  TRoot extends keyof SeidrElementTagNameMap = "div",
  TTrigger extends keyof SeidrElementTagNameMap = "button",
  TContent extends keyof SeidrElementTagNameMap = "div",
> extends UseDialogProps {
  as?: TRoot;
  dataComponent?: string;
  /** Props forwarded to the root container element. */
  rootProps?: Omit<DialogRootProps<TRoot>, "instance">;
  /** Props forwarded to the overlay Portal wrapper. */
  portalProps?: DialogPortalProps;
  /** Trigger button label or custom element. */
  trigger?: SeidrChild;
  /** Props forwarded to the trigger button. */
  triggerProps?: Omit<DialogTriggerProps<TTrigger>, "instance">;
  /** Title text or custom element for the dialog. */
  title?: SeidrChild;
  /** Props forwarded to the dialog title element. */
  titleProps?: Omit<DialogTitleProps<"h2">, "instance">;
  /** Optional description text or custom element for the dialog. */
  description?: SeidrChild;
  /** Props forwarded to the dialog description element. */
  descriptionProps?: Omit<DialogDescriptionProps<"p">, "instance">;
  /** Lazy factory rendering the dialog content body when open, receiving `{ ...dialog, closeDialog }`. */
  renderContent?: DialogRenderContent;
  /** Props forwarded to the dialog content container. */
  contentProps?: Omit<DialogContentProps<TContent>, "instance" | "renderContent">;
  /** Whether to render a backdrop overlay. Defaults to true. */
  overlay?: boolean;
  /** Props forwarded to the dialog overlay backdrop element. */
  overlayProps?: Omit<DialogOverlayProps<"div">, "instance">;
  /** Close button text, icon, or custom element. Defaults to "✕". Set to false to omit. */
  closeButton?: SeidrChild | boolean;
  /** Props forwarded to the close button element. */
  closeButtonProps?: Omit<DialogCloseButtonProps<"button">, "instance">;
}

export type DialogProps<
  TRoot extends keyof SeidrElementTagNameMap = "div",
  TTrigger extends keyof SeidrElementTagNameMap = "button",
  TContent extends keyof SeidrElementTagNameMap = "div",
> = DialogOwnProps<TRoot, TTrigger, TContent> &
  Omit<SeidrElementProps<TRoot>, keyof DialogOwnProps<TRoot, TTrigger, TContent>>;
