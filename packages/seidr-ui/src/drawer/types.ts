import type {
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type {
  DialogCloseButtonProps,
  DialogContentProps,
  DialogDescriptionProps,
  DialogOverlayProps,
  DialogPortalProps,
  DialogRootProps,
  DialogTitleProps,
  DialogTriggerProps,
  UseDialogProps,
  UseDialogResult,
} from "../dialog/types.js";
import type { DataAttrValue, DisclosureDataSet } from "../utils/dataset.js";

/** Edge from which the Drawer slides in and toward which it can be swiped to dismiss. */
export type DrawerDirection = "top" | "right" | "bottom" | "left";

/** Current drag/swipe offset in pixels along each axis. */
export interface DrawerSwipeOffset {
  x: number;
  y: number;
}

/** Detail payload emitted when an Overlay swipe gesture finishes or is cancelled. */
export interface DrawerSwipeEndDetail {
  /** Whether the swipe exceeded the dismiss threshold and closed the Drawer. */
  dismissed: boolean;
  /** Final drag distance in pixels along the active swipe direction. */
  offset: number;
  /** Release velocity in px/ms along the active swipe direction. */
  velocity: number;
  /** Active Drawer edge direction during the gesture. */
  direction: DrawerDirection;
}

/** Semantic dataset attributes emitted on Drawer elements. */
export interface DrawerDataSet extends DisclosureDataSet {
  /** Edge direction (`"top" | "right" | "bottom" | "left"`). */
  dataDirection: ReactiveValue<DrawerDirection>;
  /** Present (`""`) while an Overlay swipe gesture is actively dragging. */
  dataSwiping: DataAttrValue;
}

export interface UseDrawerProps extends UseDialogProps {
  /** Viewport edge the Drawer appears from and swipes away toward. Defaults to `"bottom"`. */
  direction?: ReactiveValue<DrawerDirection>;
  /** Whether dragging/swiping the Overlay dismisses the Drawer. Defaults to `true`. */
  closeOnSwipe?: ReactiveValue<boolean>;
  /** Fraction (`0..1`) of content dimension along the swipe axis required to dismiss. Defaults to `0.35`. */
  swipeThreshold?: number;
  /** Release velocity (`px/ms`) required to flick-dismiss after minimum drag. Defaults to `0.5`. */
  swipeVelocityThreshold?: number;
  /** Optional callback invoked when an Overlay swipe gesture completes or cancels. */
  onSwipeEnd?: (detail: DrawerSwipeEndDetail) => void;
}

export interface UseDrawerResult extends Omit<UseDialogResult, "dataset"> {
  /** Derived reactive Drawer edge direction. */
  direction: ReactiveValue<DrawerDirection>;
  /** Whether Overlay swipe-to-dismiss is enabled. */
  closeOnSwipe: ReactiveValue<boolean>;
  /** Fraction (`0..1`) of content dimension required to dismiss on swipe. */
  swipeThreshold: number;
  /** Flick velocity threshold (`px/ms`). */
  swipeVelocityThreshold: number;
  /** Read-only observable indicating whether an Overlay swipe gesture is in progress. */
  isSwiping: ObservableValue<boolean>;
  /** Read-only observable of the current drag offset `{ x, y }` in pixels. */
  swipeOffset: ObservableValue<DrawerSwipeOffset>;
  /** Read-only observable of normalized swipe progress (`0..1`). */
  swipeProgress: ObservableValue<number>;
  /** Cancels any active swipe gesture and resets offset/progress so the Drawer bounces back. */
  cancelSwipe: () => void;
  /** Shared semantic disclosure + direction + swiping dataset. */
  dataset: DrawerDataSet;
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export type DrawerRootProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<DialogRootProps<T>, "instance"> & {
  instance?: UseDrawerResult;
};

export type DrawerTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = Omit<
  DialogTriggerProps<T>,
  "instance"
> & {
  instance?: UseDrawerResult;
};

export type DrawerOverlayProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  DialogOverlayProps<T>,
  "instance"
> & {
  instance?: UseDrawerResult;
};

export interface DrawerContentRenderProps extends UseDrawerResult {
  /** Closes/dismisses the drawer. */
  closeDrawer: () => void;
  /** Closes/dismisses the drawer (alias matching Dialog). */
  closeDialog: () => void;
}

export type DrawerContentRenderFn = (props: DrawerContentRenderProps) => SeidrChild;

export interface DrawerRenderContentProps extends DrawerInstance {
  /** Closes/dismisses the drawer. */
  closeDrawer: () => void;
  /** Closes/dismisses the drawer (alias matching Dialog). */
  closeDialog: () => void;
}

export type DrawerRenderContent = (props: DrawerRenderContentProps) => SeidrChild;

export type DrawerContentProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  DialogContentProps<T>,
  "instance" | "renderContent"
> & {
  instance?: UseDrawerResult;
  /** Optional lazy factory evaluated when the drawer opens, receiving the coordinator and `closeDrawer`. */
  renderContent?: DrawerContentRenderFn;
};

export interface DrawerHandleOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseDrawerResult;
  dataComponent?: string;
}

export type DrawerHandleProps<T extends keyof SeidrElementTagNameMap = "div"> = DrawerHandleOptions<T> &
  Omit<SeidrElementProps<T>, keyof DrawerHandleOptions<T>>;

export interface DrawerHeaderOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseDrawerResult;
  dataComponent?: string;
}

export type DrawerHeaderProps<T extends keyof SeidrElementTagNameMap = "div"> = DrawerHeaderOptions<T> &
  Omit<SeidrElementProps<T>, keyof DrawerHeaderOptions<T>>;

export interface DrawerFooterOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseDrawerResult;
  dataComponent?: string;
}

export type DrawerFooterProps<T extends keyof SeidrElementTagNameMap = "div"> = DrawerFooterOptions<T> &
  Omit<SeidrElementProps<T>, keyof DrawerFooterOptions<T>>;

export type DrawerCloseButtonProps<T extends keyof SeidrElementTagNameMap = "button"> = Omit<
  DialogCloseButtonProps<T>,
  "instance"
> & {
  instance?: UseDrawerResult;
};

export type DrawerTitleProps<T extends keyof SeidrElementTagNameMap = "h2"> = Omit<DialogTitleProps<T>, "instance"> & {
  instance?: UseDrawerResult;
};

export type DrawerDescriptionProps<T extends keyof SeidrElementTagNameMap = "p"> = Omit<
  DialogDescriptionProps<T>,
  "instance"
> & {
  instance?: UseDrawerResult;
};

export interface DrawerPortalProps extends DialogPortalProps {}

export interface DrawerInstance extends UseDrawerResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DrawerRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<DrawerTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Overlay: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DrawerOverlayProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DrawerContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Handle: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DrawerHandleProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Header: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DrawerHeaderProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Title: <T extends keyof SeidrElementTagNameMap = "h2">(
    props?: Omit<DrawerTitleProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "p">(
    props?: Omit<DrawerDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Footer: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<DrawerFooterProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  CloseButton: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<DrawerCloseButtonProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Portal: (props?: DrawerPortalProps, children?: SeidrChild) => SeidrChild;
}

// ---------------------------------------------------------------------------
// Tier 1 All-in-One Drawer Props
// ---------------------------------------------------------------------------

export interface DrawerOwnProps<
  TRoot extends keyof SeidrElementTagNameMap = "div",
  TTrigger extends keyof SeidrElementTagNameMap = "button",
  TContent extends keyof SeidrElementTagNameMap = "div",
> extends UseDrawerProps {
  as?: TRoot;
  dataComponent?: string;
  /** Props forwarded to the root container element. */
  rootProps?: Omit<DrawerRootProps<TRoot>, "instance">;
  /** Props forwarded to the overlay Portal wrapper. */
  portalProps?: DrawerPortalProps;
  /** Trigger button label or custom element. */
  trigger?: SeidrChild;
  /** Props forwarded to the trigger button. */
  triggerProps?: Omit<DrawerTriggerProps<TTrigger>, "instance">;
  /** Whether to render a visual Handle bar inside Content. Defaults to `true`. */
  handle?: boolean;
  /** Props forwarded to the Handle element. */
  handleProps?: Omit<DrawerHandleProps<"div">, "instance">;
  /** Props forwarded to the Header container grouping Title and Description. */
  headerProps?: Omit<DrawerHeaderProps<"div">, "instance">;
  /** Title text or custom element for the drawer. */
  title?: SeidrChild;
  /** Props forwarded to the drawer title element. */
  titleProps?: Omit<DrawerTitleProps<"h2">, "instance">;
  /** Optional description text or custom element for the drawer. */
  description?: SeidrChild;
  /** Props forwarded to the drawer description element. */
  descriptionProps?: Omit<DrawerDescriptionProps<"p">, "instance">;
  /** Optional footer content placed at the bottom of the drawer. */
  footer?: SeidrChild;
  /** Props forwarded to the Footer container element. */
  footerProps?: Omit<DrawerFooterProps<"div">, "instance">;
  /** Lazy factory rendering the drawer content body when open, receiving `{ ...drawer, closeDrawer, closeDialog }`. */
  renderContent?: DrawerRenderContent;
  /** Props forwarded to the drawer content container. */
  contentProps?: Omit<DrawerContentProps<TContent>, "instance" | "renderContent">;
  /** Whether to render a backdrop overlay. Defaults to true. */
  overlay?: boolean;
  /** Props forwarded to the drawer overlay backdrop element. */
  overlayProps?: Omit<DrawerOverlayProps<"div">, "instance">;
  /** Close button text, icon, or custom element. Defaults to "✕". Set to false to omit. */
  closeButton?: SeidrChild | boolean;
  /** Props forwarded to the close button element. */
  closeButtonProps?: Omit<DrawerCloseButtonProps<"button">, "instance">;
}

export type DrawerProps<
  TRoot extends keyof SeidrElementTagNameMap = "div",
  TTrigger extends keyof SeidrElementTagNameMap = "button",
  TContent extends keyof SeidrElementTagNameMap = "div",
> = DrawerOwnProps<TRoot, TTrigger, TContent> &
  Omit<SeidrElementProps<TRoot>, keyof DrawerOwnProps<TRoot, TTrigger, TContent>>;
