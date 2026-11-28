import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  getComponentScope,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SELECT, DATA_PART_VALUE } from "../constants.js";
import { flattenNodes } from "../utils/collection.js";
import { combineReactive, toDataAttr } from "../utils/reactive.js";
import type { SelectItemData, SelectSectionData, SelectValueProps } from "./types.js";

/**
 * Element reflecting the currently selected value or placeholder within a Select.
 */
export function SelectValue<T extends keyof SeidrElementTagNameMap = "span">(
  props: SelectValueProps<T> = {} as SelectValueProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance: select,
    dataComponent = DATA_COMPONENT_SELECT,
    id: userId,
    placeholder,
    formatValue,
    ...rest
  } = props;

  if (!select) {
    throw new SeidrError("SelectValue requires an instance coordinator");
  }

  const resolvedId = userId ?? select.valueId;
  const unregisterValueId = select.registerValueId(resolvedId);
  if (getComponentScope()) {
    onUnmounted(unregisterValueId);
  }

  let content: SeidrChild;

  if (!isUndef(children) && children !== null) {
    content = children;
  } else {
    content = combineReactive([select.listbox.selectedValues, select.normalizedOptions], () => {
      const currentSelected = select.listbox.selectedValues();
      const allNodes = unwrapValue(select.normalizedOptions);

      if (currentSelected.length === 0) {
        return placeholder ?? select.placeholder ?? "";
      }

      const flat = flattenNodes<SelectItemData, SelectSectionData>(allNodes);

      const selectedNodes: SelectItemData[] = currentSelected.map((val) => {
        const match = flat.find((i) => i.value === val);
        return match ?? { value: val, label: val, textValue: val, disabled: false };
      });

      if (formatValue) {
        return formatValue(selectedNodes);
      }

      if (select.isMultiple) {
        return selectedNodes.map((i) => i.textValue ?? String(i.label ?? i.value)).join(", ");
      }

      const first = selectedNodes[0];
      return first ? (first.label ?? first.textValue ?? first.value) : (placeholder ?? select.placeholder ?? "");
    });
  }

  return $(
    as,
    {
      id: resolvedId,
      dataComponent,
      dataPart: DATA_PART_VALUE,
      dataPlaceholderShown: toDataAttr(select.isEmpty),
      ...select.formControl.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    content,
  );
}
