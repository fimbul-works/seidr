import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  getComponentScope,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_INPUT } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toARIABool, toARIABoolStrict } from "../utils/reactive.js";
import type { ComboboxInputProps } from "./types.js";

/**
 * Editable text input element for searching and filtering combobox options.
 */
export function ComboboxInput<T extends keyof SeidrElementTagNameMap = "input">(
  props: ComboboxInputProps<T> = {} as ComboboxInputProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    as = "input" as T,
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    id: userId,
    ref: userRef,
    oninput: userOnInput,
    onkeydown: userOnKeyDown,
    onfocus: userOnFocus,
    onblur: userOnBlur,
    onclick: userOnClick,
    ...rawRest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxInput requires an instance coordinator");
  }

  if (!isUndef(userId)) {
    const unregisterField = combobox.formControl.registerField(userId);
    if (getComponentScope()) {
      onUnmounted(unregisterField);
    }
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const inputRef = combobox.inputRef as unknown as Ref<SeidrElementTagNameMap[T]>;
  const mergedRef = isRef(userRef) ? composeRefs<SeidrElementTagNameMap[T]>(inputRef, userRef) : inputRef;

  if (isRef(userRef) && getComponentScope()) {
    onUnmounted(() => {
      combobox.inputRef(null);
      userRef(null);
    });
  }

  const handleInput = composeEventHandlers<InputEvent>(
    userOnInput,
    (e) => {
      combobox.handleInput(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      combobox.handleInputKeyDown(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers<FocusEvent>(
    userOnFocus,
    (e) => {
      combobox.handleInputFocus(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleBlur = composeEventHandlers<FocusEvent>(
    userOnBlur,
    (e) => {
      combobox.handleInputBlur(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    (e) => {
      combobox.handleInputClick(e);
    },
    { checkDefaultPrevented: true },
  );

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: combobox.formControl.ariaLabelledBy,
    fieldId: combobox.formControl.fieldId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: combobox.formControl.ariaDescribedBy,
  });

  return $(as, {
    ...(combobox.placeholder !== undefined ? { placeholder: combobox.placeholder } : {}),
    ...rest,
    ref: mergedRef,
    id: combobox.formControl.fieldId,
    type: "text",
    role: "combobox",
    dataComponent,
    dataPart: DATA_PART_INPUT,
    ...combobox.formControl.dataset,
    value: combobox.inputValue,
    disabled: combobox.isDisabled,
    readOnly: combobox.isReadOnly,
    required: combobox.isRequired,
    autoComplete: "off",
    autoCorrect: "off",
    spellCheck: false,
    ariaHasPopup: "listbox",
    ariaAutoComplete: "list",
    ariaExpanded: toARIABoolStrict(combobox.isOpen),
    ariaControls: mapReactive(combobox.isOpen, (o) => (o ? combobox.listboxId : undefined)),
    ariaActiveDescendant: combobox.activeDescendantId,
    ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
    ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
    ariaLabelledBy,
    ariaDescribedBy,
    ariaInvalid: toARIABool(combobox.formControl.isInvalid),
    ariaRequired: toARIABool(combobox.isRequired),
    ariaDisabled: toARIABool(combobox.isDisabled),
    ariaReadOnly: toARIABool(combobox.isReadOnly),
    oninput: handleInput,
    onkeydown: handleKeyDown,
    onfocus: handleFocus,
    onblur: handleBlur,
    onclick: handleClick,
  } as SeidrElementProps<T>);
}
