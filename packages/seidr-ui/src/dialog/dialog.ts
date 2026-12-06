import { isArr, isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_DIALOG } from "../constants.js";
import { createDialog } from "./create-dialog.js";
import type { DialogContentProps, DialogProps, DialogRootProps, DialogTriggerProps } from "./types.js";

function DialogFactory<
  TRoot extends keyof SeidrElementTagNameMap = "div",
  TTrigger extends keyof SeidrElementTagNameMap = "button",
  TContent extends keyof SeidrElementTagNameMap = "div",
>(props: DialogProps<TRoot, TTrigger, TContent>): SeidrElementTagNameMap[TRoot] {
  const {
    id,
    defaultOpen,
    open,
    onOpenChange,
    isModal,
    closeOnOutsideClick,
    closeOnEscapeKeyDown,
    preventScroll,
    portal = true,
    portalTarget,
    portalProps,
    as = "div" as TRoot,
    dataComponent = DATA_COMPONENT_DIALOG,
    rootProps,
    trigger,
    triggerProps,
    title,
    titleProps,
    description,
    descriptionProps,
    renderContent,
    contentProps,
    overlay = true,
    overlayProps,
    closeButton = "✕",
    closeButtonProps,
    ...rest
  } = props;

  const dialog = createDialog({
    id,
    defaultOpen,
    open,
    onOpenChange,
    isModal,
    closeOnOutsideClick,
    closeOnEscapeKeyDown,
    preventScroll,
    portal,
    portalTarget,
  });

  const renderDialogBody = (): SeidrChild => {
    const contentChildren: SeidrChild[] = [];

    if (closeButton !== false) {
      contentChildren.push(
        dialog.CloseButton(
          { dataComponent, ...closeButtonProps },
          closeButton === true ? "✕" : (closeButton as SeidrChild),
        ),
      );
    }

    if (!isUndef(title)) {
      contentChildren.push(dialog.Title({ dataComponent, ...titleProps }, title));
    }

    if (!isUndef(description)) {
      contentChildren.push(dialog.Description({ dataComponent, ...descriptionProps }, description));
    }

    if (renderContent) {
      const rendered = renderContent({ ...dialog, closeDialog: dialog.close });
      if (isArr(rendered)) {
        contentChildren.push(...rendered);
      } else if (!isUndef(rendered)) {
        contentChildren.push(rendered);
      }
    }

    return contentChildren;
  };

  const overlayEl = overlay ? dialog.Overlay({ dataComponent, ...overlayProps }) : null;
  const contentEl = dialog.Content<TContent>({
    dataComponent,
    ...contentProps,
    renderContent: renderDialogBody,
  } as Omit<DialogContentProps<TContent>, "instance">);

  const rootChildren: SeidrChild[] = [];

  if (!isUndef(trigger)) {
    rootChildren.push(
      dialog.Trigger<TTrigger>(
        { dataComponent, ...triggerProps } as Omit<DialogTriggerProps<TTrigger>, "instance">,
        trigger,
      ),
    );
  }

  rootChildren.push(
    dialog.Portal(
      {
        ...portalProps,
        target: portalProps?.target ?? portalTarget,
        portal: portalProps?.portal ?? portal,
      },
      [overlayEl, contentEl],
    ),
  );

  return dialog.Root(
    { as, dataComponent, ...rootProps, ...rest } as Omit<DialogRootProps<TRoot>, "instance">,
    rootChildren,
  );
}

/**
 * All-in-One Dialog component (Tier 1).
 * Features WAI-ARIA role="dialog", focus trapping, outside pointer dismissal,
 * escape dismissal, body scroll lock, screen reader isolation, and portaling.
 */
export const Dialog = createComponent(DialogFactory, "Dialog");
