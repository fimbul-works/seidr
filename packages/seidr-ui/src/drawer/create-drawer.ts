import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_DRAWER } from "../constants.js";
import { DialogCloseButton } from "../dialog/dialog-close-button.js";
import { DialogDescription } from "../dialog/dialog-description.js";
import { DialogRoot } from "../dialog/dialog-root.js";
import { DialogTitle } from "../dialog/dialog-title.js";
import { DialogTrigger } from "../dialog/dialog-trigger.js";
import type {
  DialogCloseButtonProps,
  DialogDescriptionProps,
  DialogRootProps,
  DialogTitleProps,
  DialogTriggerProps,
} from "../dialog/types.js";
import { createOverlayPortal } from "../utils/portal.js";
import { DrawerContent } from "./drawer-content.js";
import { DrawerFooter } from "./drawer-footer.js";
import { DrawerHandle } from "./drawer-handle.js";
import { DrawerHeader } from "./drawer-header.js";
import { DrawerOverlay } from "./drawer-overlay.js";
import type {
  DrawerCloseButtonProps,
  DrawerContentProps,
  DrawerDescriptionProps,
  DrawerFooterProps,
  DrawerHandleProps,
  DrawerHeaderProps,
  DrawerInstance,
  DrawerOverlayProps,
  DrawerRootProps,
  DrawerTitleProps,
  DrawerTriggerProps,
  UseDrawerProps,
} from "./types.js";
import { useDrawer } from "./use-drawer.js";

/**
 * Creates a fine-grained Drawer coordinator with pre-bound compound element helpers (Tier 2).
 */
export function createDrawer(options: UseDrawerProps = {}): DrawerInstance {
  const instance = useDrawer(options);

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<DrawerRootProps<T>, "instance"> = {} as Omit<DrawerRootProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    DialogRoot<T>(
      {
        instance,
        dataComponent: DATA_COMPONENT_DRAWER,
        ...props,
      } as DialogRootProps<T>,
      children,
    );

  const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<DrawerTriggerProps<T>, "instance"> = {} as Omit<DrawerTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    DialogTrigger<T>(
      {
        instance,
        dataComponent: DATA_COMPONENT_DRAWER,
        ...props,
      } as DialogTriggerProps<T>,
      children,
    );

  const Overlay = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<DrawerOverlayProps<T>, "instance"> = {} as Omit<DrawerOverlayProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    DrawerOverlay<T>({ instance, ...props } as DrawerOverlayProps<T>, children);

  const Content = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<DrawerContentProps<T>, "instance"> = {} as Omit<DrawerContentProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    DrawerContent<T>({ instance, ...props } as DrawerContentProps<T>, children);

  const Handle = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<DrawerHandleProps<T>, "instance"> = {} as Omit<DrawerHandleProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => DrawerHandle<T>({ instance, ...props } as DrawerHandleProps<T>, children);

  const Header = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<DrawerHeaderProps<T>, "instance"> = {} as Omit<DrawerHeaderProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => DrawerHeader<T>({ instance, ...props } as DrawerHeaderProps<T>, children);

  const Title = <T extends keyof SeidrElementTagNameMap = "h2">(
    props: Omit<DrawerTitleProps<T>, "instance"> = {} as Omit<DrawerTitleProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    DialogTitle<T>(
      {
        instance,
        dataComponent: DATA_COMPONENT_DRAWER,
        ...props,
      } as DialogTitleProps<T>,
      children,
    );

  const Description = <T extends keyof SeidrElementTagNameMap = "p">(
    props: Omit<DrawerDescriptionProps<T>, "instance"> = {} as Omit<DrawerDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    DialogDescription<T>(
      {
        instance,
        dataComponent: DATA_COMPONENT_DRAWER,
        ...props,
      } as DialogDescriptionProps<T>,
      children,
    );

  const Footer = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<DrawerFooterProps<T>, "instance"> = {} as Omit<DrawerFooterProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => DrawerFooter<T>({ instance, ...props } as DrawerFooterProps<T>, children);

  const CloseButton = <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<DrawerCloseButtonProps<T>, "instance"> = {} as Omit<DrawerCloseButtonProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    DialogCloseButton<T>(
      {
        instance,
        dataComponent: DATA_COMPONENT_DRAWER,
        ...props,
      } as DialogCloseButtonProps<T>,
      children,
    );

  const Portal = createOverlayPortal({
    defaultTarget: instance.portalTarget,
    defaultPortal: instance.portal,
    name: "DrawerPortal",
  });

  return {
    ...instance,
    Root,
    Trigger,
    Overlay,
    Content,
    Handle,
    Header,
    Title,
    Description,
    Footer,
    CloseButton,
    Portal,
  };
}
