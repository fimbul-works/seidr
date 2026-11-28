import {
  $,
  composeRefs,
  createRef,
  createValue,
  getComponentScope,
  inClient,
  isObservable,
  isRef,
  List,
  mergeStyleProps,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SELECT, DATA_PART_HIDDEN_SELECT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { flattenNodes } from "../utils/collection.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive } from "../utils/reactive.js";
import type { SelectHiddenSelectProps, SelectItemData, SelectSectionData } from "./types.js";

/**
 * Visually hidden native `<select>` element for form participation, validation, and browser autofill.
 */
export function SelectHiddenSelect(props: SelectHiddenSelectProps = {}): SeidrElementTagNameMap["select"] {
  const {
    instance: select,
    dataComponent = DATA_COMPONENT_SELECT,
    ref: userRef,
    style: userStyle,
    onchange: userOnChange,
    ...rest
  } = props;

  if (!select) {
    throw new SeidrError("SelectHiddenSelect requires an instance coordinator");
  }

  const selectRef = createRef<HTMLSelectElement>();
  const mergedRef = isRef(userRef) ? composeRefs(selectRef, userRef) : selectRef;

  if (getComponentScope()) {
    onUnmounted(() => {
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  let isSyncingFromState = false;

  inClient(() => {
    select.listbox.selectedValues.watch((vals) => {
      const el = selectRef();
      if (!el) return;

      isSyncingFromState = true;
      try {
        for (const opt of Array.from(el.options)) {
          opt.selected = vals.includes(opt.value);
        }
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } finally {
        isSyncingFromState = false;
      }
    });
  });

  const handleChange = composeEventHandlers<Event>(
    userOnChange,
    (e) => {
      if (isSyncingFromState) return;

      const el = e.currentTarget as HTMLSelectElement | null;
      if (!el) return;

      const nextValues = select.isMultiple
        ? Array.from(el.selectedOptions).map((opt) => opt.value)
        : el.value
          ? [el.value]
          : [];

      select.setSelectedValues(nextValues);

      // Keep native select options synced if change was blocked (disabled/readOnly) or rejected in controlled mode
      const authoritative = select.listbox.selectedValues();
      isSyncingFromState = true;
      try {
        for (const opt of Array.from(el.options)) {
          opt.selected = authoritative.includes(opt.value);
        }
      } finally {
        isSyncingFromState = false;
      }
    },
    { checkDefaultPrevented: true },
  );

  const flatOptions = mapReactive(select.normalizedOptions, (nodes) =>
    flattenNodes<SelectItemData, SelectSectionData>(nodes),
  );

  let optionsChildren: SeidrChild;

  if (isObservable<SelectItemData[]>(flatOptions)) {
    const listState = createValue<SelectItemData[]>(flatOptions(), { hydrate: false });
    flatOptions.watch((next) => {
      listState(next);
    });

    optionsChildren = List<SelectItemData, string>(
      listState,
      (item) => item.value,
      (itemVal) => {
        const itemKey = itemVal().value;
        return $(
          "option",
          {
            value: itemKey,
            disabled: itemVal.as((i) => Boolean(i.disabled)),
            selected: select.listbox.isSelected(itemKey),
          },
          itemVal.as((i) => i.textValue ?? String(i.label ?? i.value)),
        );
      },
      "SelectHiddenOptions",
    );
  } else {
    optionsChildren = flatOptions.map((item) =>
      $(
        "option",
        {
          value: item.value,
          disabled: Boolean(item.disabled),
          selected: select.listbox.isSelected(item.value),
        },
        item.textValue ?? String(item.label ?? item.value),
      ),
    );
  }

  return $(
    "select",
    {
      ref: mergedRef,
      name: select.name,
      disabled: select.isDisabled,
      required: select.isRequired,
      multiple: select.isMultiple,
      tabIndex: -1,
      ariaHidden: "true",
      dataComponent,
      dataPart: DATA_PART_HIDDEN_SELECT,
      style: mergeStyleProps(VISUALLY_HIDDEN_STYLES, userStyle),
      onchange: handleChange,
      ...rest,
    } as SeidrElementProps<"select">,
    optionsChildren,
  );
}
