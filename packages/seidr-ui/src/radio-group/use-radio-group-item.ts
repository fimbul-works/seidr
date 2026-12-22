import {
  type CleanupFunction,
  createRef,
  createValue,
  isValue,
  type ReactiveValue,
  type SeidrElementProps,
  unwrapValue,
} from "@fimbul-works/seidr";
import { combineARIADescribedBy } from "../utils/aria.js";
import { deriveId, mapReactive, orReactive, toDataAttr } from "../utils/reactive.js";
import type {
  RadioGroupItemDataSet,
  UseRadioGroupItemOptions,
  UseRadioGroupItemResult,
  UseRadioGroupResult,
} from "./types.js";

/**
 * Headless hook managing state, accessibility attributes, and identifiers
 * for an individual RadioGroup option item.
 */
export function useRadioGroupItem(
  group: UseRadioGroupResult,
  options: UseRadioGroupItemOptions,
): UseRadioGroupItemResult {
  const value = options.value;
  const id: ReactiveValue<string> = options.id ?? deriveId(group.id, `item-${value}`);
  const inputId: ReactiveValue<string> = deriveId(id, "input");
  const labelId: ReactiveValue<string> = deriveId(id, "label");
  const descriptionId: ReactiveValue<string> = deriveId(id, "description");

  const inputRef = createRef<HTMLInputElement>();
  const controlRef = createRef<HTMLElement>();
  const isFocused = createValue(false, { hydrate: false });

  const isSelected: ReactiveValue<boolean> = mapReactive(group.value, (curr) => curr === value);
  const isDisabled: ReactiveValue<boolean> = orReactive(group.formControl.isDisabled, options.disabled);

  const select = () => {
    if (unwrapValue(isDisabled) || unwrapValue(group.formControl.isReadOnly)) {
      return;
    }
    group.setSelectedValue(value);
  };

  const dataset: RadioGroupItemDataSet = {
    ...group.dataset,
    dataDisabled: toDataAttr(isDisabled),
    dataChecked: toDataAttr(isSelected),
  };

  const registeredDescriptionId = createValue<string | undefined>(undefined, { hydrate: false });

  const registerDescription = (customId?: ReactiveValue<string>): CleanupFunction => {
    const effectiveId = customId ?? descriptionId;
    if (isValue(effectiveId)) {
      const unbind = effectiveId.bind((val) => {
        registeredDescriptionId(val);
      });
      return () => {
        unbind();
        registeredDescriptionId(undefined);
      };
    }
    registeredDescriptionId(effectiveId);
    return () => {
      registeredDescriptionId(undefined);
    };
  };

  const ariaDescribedBy = combineARIADescribedBy({
    internalDescribedBy: group.formControl.ariaDescribedBy,
    ariaDescribedBy: registeredDescriptionId,
  });

  const fieldProps: SeidrElementProps<"input"> = {
    id: inputId,
    type: "radio",
    name: group.name,
    value,
    checked: isSelected,
    disabled: isDisabled,
    readOnly: group.formControl.isReadOnly,
    required: group.formControl.isRequired,
    ariaLabelledBy: labelId,
    ariaDescribedBy,
    ...dataset,
  };

  return {
    id,
    value,
    isSelected,
    isDisabled,
    isFocused,
    select,
    group,
    inputRef,
    controlRef,
    dataset,
    fieldProps,
    inputId,
    labelId,
    descriptionId,
    ariaDescribedBy,
    registerDescription,
  };
}
