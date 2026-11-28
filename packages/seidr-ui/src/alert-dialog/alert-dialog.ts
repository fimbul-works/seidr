import { isArr, isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_ALERT_DIALOG } from "../constants.js";
import { createAlertDialog } from "./create-alert-dialog.js";
import type {
  AlertDialogContentProps,
  AlertDialogProps,
  AlertDialogRootProps,
  AlertDialogTriggerProps,
} from "./types.js";

/**
 * All-in-One AlertDialog component (Tier 1).
 * Features WAI-ARIA role="alertdialog", focus trapping, escape dismissal,
 * body scroll lock, screen reader isolation, portaling, and intentional
 * confirmation safety (outside click does not dismiss by default).
 */
export const AlertDialog = createComponent(
  <
    TRoot extends keyof SeidrElementTagNameMap = "div",
    TTrigger extends keyof SeidrElementTagNameMap = "button",
    TContent extends keyof SeidrElementTagNameMap = "div",
  >(
    props: AlertDialogProps<TRoot, TTrigger, TContent>,
  ): SeidrElementTagNameMap[TRoot] => {
    const {
      id,
      defaultOpen,
      open,
      onOpenChange,
      isModal,
      closeOnOutsideClick = false,
      closeOnEscapeKeyDown,
      preventScroll,
      portal = true,
      portalTarget,
      portalProps,
      as = "div" as TRoot,
      dataComponent = DATA_COMPONENT_ALERT_DIALOG,
      rootProps,
      trigger,
      triggerProps,
      title,
      titleProps,
      description,
      descriptionProps,
      content,
      contentProps,
      overlay = true,
      overlayProps,
      closeButton = "✕",
      closeButtonProps,
      ...rest
    } = props;

    const alertDialog = createAlertDialog({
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

    const contentChildren: SeidrChild[] = [];

    if (closeButton !== false) {
      contentChildren.push(
        alertDialog.CloseButton({ dataComponent, ...closeButtonProps }, closeButton === true ? "✕" : closeButton),
      );
    }

    if (!isUndef(title)) {
      contentChildren.push(alertDialog.Title({ dataComponent, ...titleProps }, title));
    }

    if (!isUndef(description)) {
      contentChildren.push(alertDialog.Description({ dataComponent, ...descriptionProps }, description));
    }

    if (isArr(content)) {
      contentChildren.push(...content);
    } else if (!isUndef(content)) {
      contentChildren.push(content);
    }

    const overlayEl = overlay ? alertDialog.Overlay({ dataComponent, ...overlayProps }) : null;
    const contentEl = alertDialog.Content<TContent>(
      { dataComponent, ...contentProps } as Omit<AlertDialogContentProps<TContent>, "instance">,
      contentChildren,
    );

    const rootChildren: SeidrChild[] = [];

    if (!isUndef(trigger)) {
      rootChildren.push(
        alertDialog.Trigger<TTrigger>(
          { dataComponent, ...triggerProps } as Omit<AlertDialogTriggerProps<TTrigger>, "instance">,
          trigger,
        ),
      );
    }

    rootChildren.push(
      alertDialog.Portal(
        {
          ...portalProps,
          target: portalProps?.target ?? portalTarget,
          portal: portalProps?.portal ?? portal,
        },
        [overlayEl, contentEl],
      ),
    );

    return alertDialog.Root(
      { as, dataComponent, ...rootProps, ...rest } as Omit<AlertDialogRootProps<TRoot>, "instance">,
      rootChildren,
    );
  },
  "AlertDialog",
);
