import { isArr, isNullish, isStr, isUndef } from "@fimbul-works/hvat";
import {
  $,
  type CleanupFunction,
  composeRefs,
  createRef,
  type DerivedValue,
  isRef,
  mergeStyleProps,
  onBeforeUnmount,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  Show,
  unwrapValue,
  waitForAnimations,
  wrapValue,
} from "@fimbul-works/seidr";
import { useEscapeKeyDown } from "../hooks/use-escape-keydown.js";
import { useFocusScope } from "../hooks/use-focus-scope.js";
import { useHideOutside } from "../hooks/use-hide-outside.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { usePreventScroll } from "../hooks/use-prevent-scroll.js";
import { PopperPositioner } from "../popper/popper-positioner.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { focusWithoutScrolling } from "../utils/focus-without-scrolling.js";
import { combineReactive, deriveId, mapReactive } from "../utils/reactive.js";
import type { MenuPanelBehaviorOptions, UseMenuResult } from "./types.js";

/**
 * Combines positional `children` and `props.children` without dropping falsy values like `0` or `""`.
 */
export function resolveMenuChildren(children?: SeidrChild, propsChildren?: SeidrChild): SeidrChild {
  const hasChildren = !isNullish(children);
  const hasPropsChildren = !isNullish(propsChildren);
  if (!hasChildren && !hasPropsChildren) return undefined;
  if (hasChildren && !hasPropsChildren) return children;
  if (!hasChildren && hasPropsChildren) return propsChildren;
  return [...(isArr(children) ? children : [children]), ...(isArr(propsChildren) ? propsChildren : [propsChildren])];
}

export interface MenuPanelProps<T extends keyof SeidrElementTagNameMap = "div"> extends MenuPanelBehaviorOptions {
  as?: T;
  dataComponent?: string;
}

export interface MenuPanelConfig {
  menu: UseMenuResult;
  defaultDataComponent: string;
  dataPart: string;
  isSub: boolean;
  renderChildren?: () => SeidrChild;
}

/**
 * Shared internal floating menu panel renderer used by both `MenuContent` and `MenuSubContent`.
 * Under Option A portal ownership, menu panels never portal themselves directly;
 * wrap them in `instance.Portal(...)` when portaling is desired.
 */
export function renderMenuPanel<T extends keyof SeidrElementTagNameMap = "div">(
  config: MenuPanelConfig,
  props: MenuPanelProps<T> & SeidrElementProps<T> = {} as MenuPanelProps<T> & SeidrElementProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { menu, defaultDataComponent, dataPart, isSub, renderChildren } = config;

  const {
    as = "div" as T,
    dataComponent = defaultDataComponent,
    id: customId,
    onOpenAutoFocus,
    onCloseAutoFocus,
    onEscapeKeyDown,
    onPointerDownOutside,
    onFocusOutside,
    onInteractOutside,
    ref: userRef,
    style: userStyle,
    onkeydown: userOnKeyDown,
    ...rawRest
  } = props;

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const renderContent = (): SeidrChild => {
    const resolvedId = customId ?? deriveId(menu.id, "content");
    const unregisterContentId = menu.registerContentId(resolvedId);

    const internalRef = createRef<HTMLElement>();
    const positionerRef = createRef<HTMLDivElement>();
    const positionerTargetRef = createRef<HTMLElement>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    internalRef.bind((el) => {
      menu.contentRef(el);
    });

    positionerRef.bind((el) => {
      positionerTargetRef(el);
    });

    const isClosed = mapReactive(menu.isOpen, (o) => !o);

    let isRightClickOutside = false;
    let hasInteractedOutside = false;

    if (!isSub) {
      useEscapeKeyDown({
        isDisabled: isClosed,
        onEscapeKeyDown: (event) => {
          if (event.defaultPrevented) return;
          onEscapeKeyDown?.(event);
          if (!event.defaultPrevented) {
            const rootTrigger = menu.rootMenu.triggerRef();
            menu.rootMenu.close(true);
            if (rootTrigger) {
              focusWithoutScrolling(rootTrigger);
            }
          }
        },
      });

      useInteractOutside(internalRef, {
        isDisabled: isClosed,
        shouldExcludeElement: (element) => menu.containsNode(element),
        onPointerDownOutside: (event) => {
          onPointerDownOutside?.(event);
          if (unwrapValue(menu.modal)) {
            isRightClickOutside = event.detail.isContextMenu;
            if (event.detail.isContextMenu) {
              event.preventDefault();
            }
          }
        },
        onFocusOutside: (event) => {
          onFocusOutside?.(event);
          if (unwrapValue(menu.isOpen) && unwrapValue(menu.modal)) {
            event.preventDefault();
          }
        },
        onInteractOutside: (event) => {
          onInteractOutside?.(event);
          if (!event.defaultPrevented) {
            hasInteractedOutside = true;
            if (event.detail.originalEvent.type === "pointerdown") {
              menu.rootMenu.close(true);
            }
          }
        },
      });

      const isHideOutsideDisabled = combineReactive([menu.isOpen, menu.modal], () => {
        return !(unwrapValue(menu.isOpen) && unwrapValue(menu.modal));
      });

      useHideOutside({
        isDisabled: isHideOutsideDisabled,
        targets: [positionerTargetRef, menu.triggerRef, menu.nestedMenuElements],
      });

      const isPreventScrollDisabled = combineReactive([menu.isOpen, menu.preventScroll], () => {
        return !(unwrapValue(menu.isOpen) && unwrapValue(menu.preventScroll));
      });

      usePreventScroll({
        isDisabled: isPreventScrollDisabled,
      });
    } else {
      let unregisterNestedMenu: CleanupFunction | undefined;
      positionerRef.bind((el) => {
        unregisterNestedMenu?.();
        unregisterNestedMenu = el ? menu.rootMenu.registerNestedMenuElement(el) : undefined;
      });
      onUnmounted(() => {
        unregisterNestedMenu?.();
        unregisterNestedMenu = undefined;
      });
    }

    const shouldTrapFocus = combineReactive([menu.isOpen, menu.modal], () => {
      return !isSub && unwrapValue(menu.isOpen) && unwrapValue(menu.modal);
    });

    useFocusScope(positionerTargetRef, {
      trapFocus: shouldTrapFocus,
      onMountAutoFocus: (event) => {
        if (!unwrapValue(menu.isOpen)) {
          event.preventDefault();
          return;
        }
        onOpenAutoFocus?.(event);
        if (!event.defaultPrevented) {
          event.preventDefault();
          if (isNullish(menu.highlightedValue())) {
            const content = internalRef();
            if (content) {
              focusWithoutScrolling(content);
            }
          }
        }
      },
      onUnmountAutoFocus: (event) => {
        onCloseAutoFocus?.(event);
        if (!event.defaultPrevented) {
          if (!isSub) {
            const trigger = menu.triggerRef();
            if (trigger && !isRightClickOutside && !hasInteractedOutside) {
              focusWithoutScrolling(trigger);
            }
          }
          event.preventDefault();
        }
        isRightClickOutside = false;
        hasInteractedOutside = false;
      },
    });

    onBeforeUnmount((signal) => {
      const el = internalRef();
      if (!el) return;
      el.setAttribute("data-exiting", "");
      return waitForAnimations(el, { signal });
    });

    onUnmounted(() => {
      unregisterContentId();
      menu.contentRef(null);
      positionerTargetRef(null);
    });

    const handleKeyDown = composeEventHandlers<KeyboardEvent>(
      userOnKeyDown,
      (e) => {
        if (e.key === "Escape") {
          onEscapeKeyDown?.(e);
          if (e.defaultPrevented) return;
        }
        menu.handleContentKeyDown(e);
      },
      { checkDefaultPrevented: true },
    );

    const baseStyle = {
      position: "relative",
    } as ReactiveStyleDeclaration;

    const combinedStyle = isStr(unwrapValue(userStyle))
      ? mapReactive(userStyle as ReactiveValue<string>, (s) => `position: relative; ${s}`)
      : mergeStyleProps(baseStyle, userStyle);

    const ariaLabelledBy =
      ariaProps.ariaLabelledBy ?? (isUndef(ariaProps.ariaLabel) ? menu.registeredTriggerId : undefined);

    const resolvedContentChildren = renderChildren ? renderChildren() : children;

    const contentEl = $(
      as,
      {
        id: resolvedId,
        ref: mergedRef,
        role: "menu",
        tabIndex: -1,
        ariaLabelledBy,
        ariaLabel: ariaProps.ariaLabel,
        ariaDescribedBy: ariaProps.ariaDescribedBy,
        ariaErrorMessage: ariaProps.ariaErrorMessage,
        dataComponent,
        dataPart,
        ...menu.dataset,
        style: combinedStyle,
        onkeydown: handleKeyDown,
        ...rest,
      } as SeidrElementProps<T>,
      resolvedContentChildren,
    );

    return PopperPositioner<"div">(
      {
        instance: menu.popper,
        ref: positionerRef,
        dataComponent: isStr(dataComponent) ? dataComponent : defaultDataComponent,
      },
      contentEl,
    );
  };

  return Show(wrapValue(menu.isOpen), renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
