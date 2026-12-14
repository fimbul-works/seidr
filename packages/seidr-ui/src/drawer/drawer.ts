import { isArr, isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_DRAWER } from "../constants.js";
import { createDrawer } from "./create-drawer.js";
import type { DrawerContentProps, DrawerProps, DrawerRootProps, DrawerTriggerProps } from "./types.js";

function DrawerFactory<
  TRoot extends keyof SeidrElementTagNameMap = "div",
  TTrigger extends keyof SeidrElementTagNameMap = "button",
  TContent extends keyof SeidrElementTagNameMap = "div",
>(props: DrawerProps<TRoot, TTrigger, TContent>): SeidrElementTagNameMap[TRoot] {
  const {
    id,
    defaultOpen,
    open,
    onOpenChange,
    isModal,
    closeOnOutsideClick,
    closeOnEscapeKeyDown,
    preventScroll,
    direction = "bottom",
    closeOnSwipe = true,
    swipeThreshold,
    swipeVelocityThreshold,
    onSwipeEnd,
    portal = true,
    portalTarget,
    portalProps,
    as = "div" as TRoot,
    dataComponent = DATA_COMPONENT_DRAWER,
    rootProps,
    trigger,
    triggerProps,
    handle = true,
    handleProps,
    headerProps,
    title,
    titleProps,
    description,
    descriptionProps,
    footer,
    footerProps,
    renderContent,
    contentProps,
    overlay = true,
    overlayProps,
    closeButton = "✕",
    closeButtonProps,
    ...rest
  } = props;

  const drawer = createDrawer({
    id,
    defaultOpen,
    open,
    onOpenChange,
    isModal,
    closeOnOutsideClick,
    closeOnEscapeKeyDown,
    preventScroll,
    direction,
    closeOnSwipe,
    swipeThreshold,
    swipeVelocityThreshold,
    onSwipeEnd,
    portal,
    portalTarget,
  });

  const renderDrawerBody = (): SeidrChild => {
    const contentChildren: SeidrChild[] = [];

    if (handle !== false) {
      contentChildren.push(drawer.Handle({ dataComponent, ...handleProps }));
    }

    if (closeButton !== false) {
      contentChildren.push(
        drawer.CloseButton(
          { dataComponent, ...closeButtonProps },
          closeButton === true ? "✕" : (closeButton as SeidrChild),
        ),
      );
    }

    if (!isUndef(title) || !isUndef(description)) {
      const headerChildren: SeidrChild[] = [];
      if (!isUndef(title)) {
        headerChildren.push(drawer.Title({ dataComponent, ...titleProps }, title));
      }
      if (!isUndef(description)) {
        headerChildren.push(drawer.Description({ dataComponent, ...descriptionProps }, description));
      }
      contentChildren.push(drawer.Header({ dataComponent, ...headerProps }, headerChildren));
    }

    if (renderContent) {
      const rendered = renderContent({ ...drawer, closeDrawer: drawer.close, closeDialog: drawer.close });
      if (isArr(rendered)) {
        contentChildren.push(...rendered);
      } else if (!isUndef(rendered)) {
        contentChildren.push(rendered);
      }
    }

    if (!isUndef(footer)) {
      contentChildren.push(drawer.Footer({ dataComponent, ...footerProps }, footer));
    }

    return contentChildren;
  };

  const overlayEl = overlay ? drawer.Overlay({ dataComponent, ...overlayProps }) : null;
  const contentEl = drawer.Content<TContent>({
    dataComponent,
    ...contentProps,
    renderContent: renderDrawerBody,
  } as Omit<DrawerContentProps<TContent>, "instance">);

  const rootChildren: SeidrChild[] = [];

  if (!isUndef(trigger)) {
    rootChildren.push(
      drawer.Trigger<TTrigger>(
        { dataComponent, ...triggerProps } as Omit<DrawerTriggerProps<TTrigger>, "instance">,
        trigger,
      ),
    );
  }

  rootChildren.push(
    drawer.Portal(
      {
        ...portalProps,
        target: portalProps?.target ?? portalTarget,
        portal: portalProps?.portal ?? portal,
      },
      [overlayEl, contentEl],
    ),
  );

  return drawer.Root(
    { as, dataComponent, ...rootProps, ...rest } as Omit<DrawerRootProps<TRoot>, "instance">,
    rootChildren,
  );
}

/**
 * All-in-One Drawer component (Tier 1).
 * Edge-anchored modal or non-modal overlay panel (`top`, `right`, `bottom`, `left`)
 * with WAI-ARIA role="dialog", focus trapping, Escape dismissal, and Overlay swipe-to-dismiss.
 */
export const Drawer = createComponent(DrawerFactory, "Drawer");
