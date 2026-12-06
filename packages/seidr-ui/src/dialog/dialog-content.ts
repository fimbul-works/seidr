import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  type DerivedValue,
  getComponentScope,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DIALOG, DATA_PART_CONTENT } from "../constants.js";
import { useEscapeKeyDown } from "../hooks/use-escape-keydown.js";
import { useFocusScope } from "../hooks/use-focus-scope.js";
import { useHideOutside } from "../hooks/use-hide-outside.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { usePreventScroll } from "../hooks/use-prevent-scroll.js";
import { extractARIAProps } from "../utils/aria.js";
import { contains } from "../utils/dom.js";
import { focusWithoutScrolling } from "../utils/focus-without-scrolling.js";
import { deriveId, mapReactive, toARIABool } from "../utils/reactive.js";
import type { DialogContentProps } from "./types.js";

/**
 * Main content container for Dialog that renders when open.
 * Under Option A portal ownership, `DialogContent` never portals itself directly;
 * wrap it in `instance.Portal(...)` when portaling is desired.
 */
export function DialogContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: DialogContentProps<T> = {} as DialogContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: dialog,
    dataComponent = DATA_COMPONENT_DIALOG,
    role = "dialog",
    id: customId,
    renderContent: renderContentProp,
    onOpenAutoFocus,
    onCloseAutoFocus,
    onEscapeKeyDown,
    onPointerDownOutside,
    onFocusOutside,
    onInteractOutside,
    ref: userRef,
    ...rawRest
  } = props;

  if (!dialog) {
    throw new SeidrError("DialogContent requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const renderContent = (): SeidrElementTagNameMap[T] => {
    const resolvedId = customId ?? deriveId(dialog.id, "content");
    const unregisterContentId = dialog.registerContentId(resolvedId);

    const internalRef = createRef<HTMLElement>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    internalRef.bind((el) => {
      dialog.contentRef(el);
    });

    useEscapeKeyDown({
      onEscapeKeyDown: (event) => {
        onEscapeKeyDown?.(event);
        if (!event.defaultPrevented && unwrapValue(dialog.closeOnEscapeKeyDown)) {
          dialog.close();
        }
      },
    });

    useInteractOutside(internalRef, {
      shouldExcludeElement: (element) => contains(dialog.triggerRef(), element),
      onPointerDownOutside: (event) => {
        onPointerDownOutside?.(event);
        if (unwrapValue(dialog.isModal) && event.detail.isContextMenu) {
          event.preventDefault();
        }
      },
      onFocusOutside: (event) => {
        onFocusOutside?.(event);
        if (unwrapValue(dialog.isModal)) {
          event.preventDefault();
        }
      },
      onInteractOutside: (event) => {
        onInteractOutside?.(event);
        if (
          !event.defaultPrevented &&
          event.detail.originalEvent.type === "pointerdown" &&
          unwrapValue(dialog.closeOnOutsideClick)
        ) {
          dialog.close();
        }
      },
    });

    useFocusScope(internalRef, {
      trapFocus: dialog.isModal,
      onMountAutoFocus: onOpenAutoFocus,
      onUnmountAutoFocus: (event) => {
        onCloseAutoFocus?.(event);
        if (!event.defaultPrevented) {
          const trigger = dialog.triggerRef();
          if (trigger) {
            focusWithoutScrolling(trigger);
            event.preventDefault();
          }
        }
      },
    });

    useHideOutside({
      isDisabled: mapReactive(dialog.isModal, (m) => !m),
      targets: internalRef,
    });

    usePreventScroll({
      isDisabled: mapReactive(dialog.preventScroll, (p) => !p),
    });

    if (getComponentScope()) {
      onUnmounted(() => {
        unregisterContentId();
        dialog.contentRef(null);
        if (isRef(userRef)) {
          userRef(null);
        }
      });
    }

    const resolvedChildren = renderContentProp ? renderContentProp({ ...dialog, closeDialog: dialog.close }) : children;

    const ariaLabelledBy = !isUndef(ariaProps.ariaLabelledBy) ? ariaProps.ariaLabelledBy : dialog.titleId;
    const ariaDescribedBy = !isUndef(ariaProps.ariaDescribedBy) ? ariaProps.ariaDescribedBy : dialog.descriptionId;

    return $(
      as,
      {
        ref: mergedRef,
        role,
        id: resolvedId,
        tabIndex: -1,
        ariaModal: toARIABool(dialog.isModal),
        ariaLabelledBy,
        ariaDescribedBy,
        ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
        ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
        dataComponent,
        dataPart: DATA_PART_CONTENT,
        ...dialog.dataset,
        ...rest,
      } as SeidrElementProps<T>,
      resolvedChildren,
    );
  };

  return Show(dialog.isOpen, renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
