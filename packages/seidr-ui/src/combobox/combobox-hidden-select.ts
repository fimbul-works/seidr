import {
  $,
  isValue,
  List,
  mergeStyleProps,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_HIDDEN_SELECT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { flattenNodes } from "../utils/collection.js";
import { composeEventHandlers } from "../utils/events.js";
import type { ComboboxHiddenSelectProps, ComboboxItemData, ComboboxSectionData } from "./types.js";

/**
 * Visually hidden native `<select>` element for standard form submissions and browser autofill.
 */
export function ComboboxHiddenSelect(props: ComboboxHiddenSelectProps = {}): SeidrElementTagNameMap["select"] {
  const {
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    name: customName,
    disabled: customDisabled,
    required: customRequired,
    style: userStyle,
    onchange: userOnChange,
    ...rest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxHiddenSelect requires an instance coordinator");
  }

  const handleChange = composeEventHandlers<Event>(
    userOnChange,
    (e) => {
      const selectEl = e.currentTarget as HTMLSelectElement | null;
      if (!selectEl) return;

      if (combobox.isMultiple) {
        const vals = Array.from(selectEl.selectedOptions)
          .map((opt) => opt.value)
          .filter(Boolean);
        combobox.setSelectedValues(vals);
      } else {
        const val = selectEl.value;
        combobox.setSelectedValues(val ? [val] : []);
      }
    },
    { checkDefaultPrevented: true },
  );

  const optionChildren: SeidrChild[] = [];
  if (!combobox.isMultiple) {
    optionChildren.push($("option", { value: "", selected: combobox.isEmpty }));
  }

  if (isValue(combobox.allOptions)) {
    const allFlattened = combobox.allOptions.as((nodes) =>
      flattenNodes<ComboboxItemData, ComboboxSectionData>(nodes ?? []),
    );
    optionChildren.push(
      List<ComboboxItemData, string>(
        allFlattened,
        (item) => item.value,
        (itemVal) => {
          const itemKey = itemVal().value;
          return $(
            "option",
            {
              value: itemVal.as((i) => i.value),
              disabled: itemVal.as((i) => Boolean(i.disabled)),
              selected: combobox.listbox.isSelected(itemKey),
            },
            [itemVal.as((i) => i.label ?? i.value)],
          );
        },
      ),
    );
  } else {
    const staticItems = flattenNodes<ComboboxItemData, ComboboxSectionData>(unwrapValue(combobox.allOptions) ?? []);
    for (const item of staticItems) {
      optionChildren.push(
        $(
          "option",
          {
            value: item.value,
            disabled: Boolean(item.disabled),
            selected: combobox.listbox.isSelected(item.value),
          },
          [item.label ?? item.value],
        ),
      );
    }
  }

  return $(
    "select",
    {
      ...rest,
      tabIndex: -1,
      ariaHidden: "true",
      name: customName ?? combobox.name,
      disabled: customDisabled ?? combobox.isDisabled,
      required: customRequired ?? combobox.isRequired,
      multiple: combobox.isMultiple ? true : undefined,
      dataComponent,
      dataPart: DATA_PART_HIDDEN_SELECT,
      style: mergeStyleProps(VISUALLY_HIDDEN_STYLES, userStyle),
      onchange: handleChange,
    } as SeidrElementProps<"select">,
    optionChildren,
  );
}
