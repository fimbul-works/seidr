import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  getComponentScope,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type SeidrElementProps,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_RADIO_GROUP, DATA_PART_ITEM_INPUT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { getOwnerDocument } from "../utils/dom.js";
import { composeEventHandlers } from "../utils/events.js";
import type { UseRadioGroupItemResult } from "./types.js";

export interface RadioGroupItemInputProps extends SeidrElementProps<"input"> {
  /**
   * Explicit radio group item instance providing reactive state.
   */
  instance?: UseRadioGroupItemResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

/**
 * The native HTML radio input that is visually hidden.
 * Ensures full WAI-ARIA radio compliance and HTML form submission compatibility.
 */
export function RadioGroupItemInput(props: RadioGroupItemInputProps = {}): HTMLInputElement {
  const {
    instance: item,
    ref: userRef,
    style,
    onclick,
    onchange,
    onfocus,
    onblur,
    onkeydown,
    dataComponent = DATA_COMPONENT_RADIO_GROUP,
    dataPart = DATA_PART_ITEM_INPUT,
    ...rawRest
  } = props;

  if (!item) {
    throw new SeidrError("RadioGroupItemInput requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: item.labelId,
    fieldId: item.inputId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: item.ariaDescribedBy,
  });

  const inputRef = isRef(userRef) ? composeRefs(item.inputRef, userRef) : item.inputRef;
  if (isRef(userRef) && getComponentScope()) {
    onUnmounted(() => {
      item.inputRef(null);
      userRef(null);
    });
  }

  const mergedStyle = mergeStyleProps(VISUALLY_HIDDEN_STYLES, style);

  const handleClick = composeEventHandlers<PointerEvent>(
    onclick,
    (e) => {
      if (unwrapValue(item.isDisabled) || item.group.formControl.isReadOnly()) {
        e.preventDefault();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleChange = composeEventHandlers<Event>(
    onchange,
    (e) => {
      const target = e.target as HTMLInputElement;
      if (target.checked) {
        item.select();
      }

      // Keep all DOM inputs in the group synchronized with current reactive state
      const root = item.group.rootRef();
      if (root) {
        const inputs = root.querySelectorAll("input");
        for (const el of inputs) {
          const radio = el as HTMLInputElement;
          if (radio.type === "radio") {
            radio.checked = item.group.isSelectedValue(radio.value);
          }
        }
      } else {
        target.checked = Boolean(unwrapValue(item.isSelected));
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    onkeydown,
    (e) => {
      const isNext = e.key === "ArrowRight" || e.key === "ArrowDown";
      const isPrev = e.key === "ArrowLeft" || e.key === "ArrowUp";
      const isHome = e.key === "Home";
      const isEnd = e.key === "End";

      if (!isNext && !isPrev && !isHome && !isEnd) {
        return;
      }

      e.preventDefault();

      const currentInput = e.currentTarget as HTMLInputElement;
      const root = item.group.rootRef();
      const groupName = currentInput.name;
      const selector = groupName
        ? `input[type="radio"][name="${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(groupName) : groupName}"]:not([disabled])`
        : 'input[type="radio"]:not([disabled])';
      const searchRoot = root ?? getOwnerDocument(currentInput);
      const inputs = Array.from(searchRoot?.querySelectorAll<HTMLInputElement>(selector) ?? []);
      if (inputs.length === 0) return;

      const currentIndex = inputs.indexOf(currentInput);
      let targetIndex = currentIndex;

      if (isHome) {
        targetIndex = 0;
      } else if (isEnd) {
        targetIndex = inputs.length - 1;
      } else if (isNext) {
        targetIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % inputs.length;
      } else if (isPrev) {
        targetIndex = currentIndex === -1 ? inputs.length - 1 : (currentIndex - 1 + inputs.length) % inputs.length;
      }

      const targetInput = inputs[targetIndex];
      if (targetInput) {
        targetInput.focus();
        if (!item.group.formControl.isReadOnly()) {
          targetInput.click();
        }
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers<FocusEvent>(onfocus, () => {
    item.isFocused(true);
  });

  const handleBlur = composeEventHandlers<FocusEvent>(onblur, () => {
    item.isFocused(false);
  });

  return $("input", {
    ...item.fieldProps,
    dataComponent,
    dataPart,
    ...rest,
    ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
    ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
    ariaLabelledBy,
    ariaDescribedBy,
    ref: inputRef,
    style: mergedStyle,
    onclick: handleClick,
    onchange: handleChange,
    onkeydown: handleKeyDown,
    onfocus: handleFocus,
    onblur: handleBlur,
  } as SeidrElementProps<"input">);
}
