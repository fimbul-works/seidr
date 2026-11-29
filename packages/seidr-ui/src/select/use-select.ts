import { isArr, isFn, isNull, isNullish, isNum, isObj, isStr, isTruthy, isUndef } from "@fimbul-works/hvat";
import {
  type CleanupFunction,
  createRef,
  createValue,
  type DerivedValue,
  getComponentScope,
  inClient,
  isObservable,
  mergeValues,
  type Observable,
  type ObservableValue,
  onUnmounted,
  type ReactiveValue,
  type SeidrChild,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useEscapeKeyDown } from "../hooks/use-escape-keydown.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { useListbox } from "../listbox/use-listbox.js";
import { usePopper } from "../popper/use-popper.js";
import { flattenNodes } from "../utils/collection.js";
import { createControlledValue } from "../utils/controlled.js";
import { createDisclosureDataSet } from "../utils/dataset.js";
import { contains } from "../utils/dom.js";
import { mapReactive } from "../utils/reactive.js";
import type {
  SelectItemData,
  SelectNode,
  SelectOptionGetter,
  SelectOptionKey,
  SelectSectionData,
  SelectValueInput,
  UseSelectOptions,
  UseSelectResult,
} from "./types.js";

function asRecord(value: object): Record<PropertyKey, unknown> {
  return value as unknown as Record<PropertyKey, unknown>;
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((val, idx) => val === b[idx]);
}

function normalizeOptions<Option, OptGroup>(
  rawList: readonly (Option | OptGroup | SelectNode<Option>)[],
  config: {
    optionValue?: SelectOptionKey<Option> | SelectOptionGetter<Option, string>;
    optionTextValue?: SelectOptionKey<Option> | SelectOptionGetter<Option, string>;
    optionDisabled?: SelectOptionKey<Option> | SelectOptionGetter<Option, boolean>;
    optionGroupChildren?: SelectOptionKey<OptGroup> | SelectOptionGetter<OptGroup, readonly Option[]>;
  },
): SelectNode<Option>[] {
  const result: SelectNode<Option>[] = [];

  for (const item of rawList) {
    if (isNullish(item)) continue;

    // Primitives: string or number
    if (isStr(item) || isNum(item)) {
      const val = String(item);
      result.push({
        type: "item",
        value: val,
        label: val,
        textValue: val,
        disabled: false,
        rawValue: item as Option,
      });
      continue;
    }

    if (isObj(item)) {
      const record = asRecord(item);

      // Check if section
      let sectionChildren: readonly unknown[] | undefined;
      if (config.optionGroupChildren) {
        const rawChildren = isFn(config.optionGroupChildren)
          ? config.optionGroupChildren(item as OptGroup)
          : record[config.optionGroupChildren];
        if (isArr(rawChildren)) {
          sectionChildren = rawChildren;
        }
      } else if ((record.type === "section" || isArr(record.items)) && isArr(record.items)) {
        sectionChildren = record.items;
      }

      if (sectionChildren) {
        const key = String(record.key ?? record.id ?? record.label ?? `sec-${result.length}`);
        const label = (record.label as SeidrChild | undefined) ?? key;
        const childNodes = normalizeOptions<Option, OptGroup>(
          sectionChildren as readonly (Option | OptGroup | SelectNode<Option>)[],
          config,
        ) as SelectItemData<Option>[];
        result.push({
          type: "section",
          key,
          label,
          items: childNodes,
          rawValue: item as Option,
        });
        continue;
      }

      // Single item
      let val: string;
      if (config.optionValue) {
        val = String(isFn(config.optionValue) ? config.optionValue(item as Option) : record[config.optionValue]);
      } else if ("value" in record) {
        val = String(record.value);
      } else {
        val = String(item);
      }

      let txt: string;
      if (config.optionTextValue) {
        txt = String(
          isFn(config.optionTextValue) ? config.optionTextValue(item as Option) : record[config.optionTextValue],
        );
      } else if ("textValue" in record && isStr(record.textValue)) {
        txt = record.textValue;
      } else if ("label" in record && (isStr(record.label) || isNum(record.label))) {
        txt = String(record.label);
      } else {
        txt = val;
      }

      let dis = false;
      if (config.optionDisabled) {
        dis = Boolean(
          isFn(config.optionDisabled) ? config.optionDisabled(item as Option) : record[config.optionDisabled],
        );
      } else if ("disabled" in record) {
        dis = Boolean(record.disabled);
      }

      const label = (record.label as SeidrChild | undefined) ?? txt;

      result.push({
        type: "item",
        value: val,
        label,
        textValue: txt,
        disabled: dis,
        description: record.description as SeidrChild | undefined,
        rawValue: item as Option,
      });
    }
  }

  return result;
}

/**
 * Headless reactive coordinator for an accessible WAI-ARIA Select dropdown.
 */
export function useSelect<Option = unknown, OptGroup = unknown>(
  options: UseSelectOptions<Option, OptGroup> = {},
): UseSelectResult<Option> {
  const {
    id: customId,
    defaultOpen = false,
    onOpenChange,
    multiple = false,
    closeOnSelection = !multiple,
    disallowEmptySelection = false,
    shouldFocusWrap = true,
    shouldFocusOnHover = true,
    disallowTypeAhead = false,
    placeholder,
    forceMount,
    portalTarget,
    placement = "bottom-start",
    gutter = 8,
    sameWidth = true,
    shift = 0,
    flip = true,
    slide = true,
    overlap = false,
    fitViewport = false,
    hideWhenDetached = false,
    detachedPadding = 0,
    arrowPadding = 4,
    overflowPadding = 8,
  } = options;

  const id = customId ?? useId("Select");
  const triggerId = `${id}-trigger`;
  const valueId = `${id}-value`;
  const listboxId = `${id}-listbox`;

  const formControl = useFormControl({
    id,
    name: options.name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
    fieldId: triggerId,
  });

  const triggerRef = createRef<HTMLElement>();
  const contentRef = createRef<HTMLElement>();
  const listboxRef = createRef<HTMLElement>();

  const registeredValueId = createValue<string | undefined>(undefined, { hydrate: false });
  const registerValueId = (newId: ReactiveValue<string> | ObservableValue<string | undefined>): CleanupFunction => {
    if (isObservable<string | undefined>(newId)) {
      const unbind = newId.bind((val) => {
        registeredValueId(val);
      });
      return () => {
        unbind();
        registeredValueId(undefined);
      };
    }
    registeredValueId(newId);
    return () => {
      registeredValueId(undefined);
    };
  };

  const isBlocked = () => formControl.isDisabled() || formControl.isReadOnly();

  // Controlled or uncontrolled open state
  const controlledOpen = createControlledValue<boolean>({
    value: options.open,
    defaultValue: Boolean(defaultOpen),
    onChange: onOpenChange,
  });

  const normalizedOptions: ReactiveValue<SelectNode<Option>[]> = mapReactive(options.options ?? [], (rawList) =>
    normalizeOptions<Option, OptGroup>(rawList ?? [], {
      optionValue: options.optionValue,
      optionTextValue: options.optionTextValue,
      optionDisabled: options.optionDisabled,
      optionGroupChildren: options.optionGroupChildren,
    }),
  );

  const getItemValue = (v: unknown): string => {
    if (isStr(v) || isNum(v)) {
      return String(v);
    }
    if (isObj(v)) {
      const record = v as Record<PropertyKey, unknown>;
      if (options.optionValue) {
        return String(isFn(options.optionValue) ? options.optionValue(v as Option) : record[options.optionValue]);
      }
      if ("value" in record) {
        return String(record.value);
      }
    }
    return String(v);
  };

  const extractKeys = (raw: SelectValueInput<Option>): string[] => {
    if (isNullish(raw)) {
      return [];
    }
    if (isArr(raw)) {
      return raw.map(getItemValue);
    }
    return [getItemValue(raw)];
  };

  const resolveEmitValue = (keys: readonly string[]): Option | Option[] | string | string[] | null => {
    const allItems = flattenNodes<SelectItemData<Option>, SelectSectionData<Option>>(unwrapValue(normalizedOptions));
    const resolved = keys.map((key) => {
      const match = allItems.find((item) => item.value === key);
      return match ? (match.rawValue ?? match.value) : key;
    });

    if (multiple) {
      return resolved as Option[] | string[];
    }
    return (resolved[0] ?? null) as Option | string | null;
  };

  const readValueInput = (
    val: SelectValueInput<Option> | Observable<SelectValueInput<Option>>,
  ): SelectValueInput<Option> => (isObservable<SelectValueInput<Option>>(val) ? val() : val);

  const defaultSelectedKeys = extractKeys(
    !isUndef(options.defaultValue) ? options.defaultValue : readValueInput(options.value),
  );

  const externalKeys: ReactiveValue<string[]> | undefined = isUndef(options.value)
    ? undefined
    : mapReactive(options.value, extractKeys);

  const controlledKeys = createControlledValue<string[]>({
    value: externalKeys,
    defaultValue: defaultSelectedKeys,
    isBlocked,
    onChange: (nextKeys) => {
      options.onChange?.(resolveEmitValue(nextKeys));
    },
  });

  // Synchronized bridge observable passed into useListbox so controlled rejection & readOnly snapping stay exact
  const listboxValueSync = createValue<string[]>(controlledKeys.get(), { hydrate: false });
  if (isObservable<string[]>(controlledKeys.value)) {
    controlledKeys.value.watch((nextKeys) => {
      if (!arraysEqual(listboxValueSync(), nextKeys)) {
        listboxValueSync(nextKeys);
      }
    });
  }

  const syncListboxToControlled = () => {
    const authoritative = controlledKeys.get();
    if (!arraysEqual(listbox.selectedValues(), authoritative)) {
      listboxValueSync([...authoritative]);
    }
  };

  const listbox = useListbox({
    id: listboxId,
    selectionMode: multiple ? "multiple" : "single",
    disallowEmptySelection,
    shouldFocusWrap,
    shouldFocusOnHover,
    disallowTypeAhead,
    disabled: formControl.isDisabled,
    value: listboxValueSync,
    onChange: (valOrVals: string | string[] | null) => {
      const nextKeys = isNullish(valOrVals) ? [] : isArr(valOrVals) ? valOrVals : [valOrVals];

      if (!arraysEqual(controlledKeys.get(), nextKeys)) {
        controlledKeys.setValue(nextKeys);
      }

      // Snap listbox back if readOnly or controlled parent rejected the update
      syncListboxToControlled();

      if (closeOnSelection && !isBlocked()) {
        close();
      }
    },
  });

  const setSelectedValues = (nextKeys: string[]) => {
    if (arraysEqual(controlledKeys.get(), nextKeys)) {
      return;
    }
    controlledKeys.setValue(nextKeys);
    syncListboxToControlled();
  };

  const popper = usePopper({
    anchorRef: triggerRef,
    contentRef,
    placement,
    gutter,
    sameWidth,
    shift,
    flip,
    slide,
    overlap,
    fitViewport,
    hideWhenDetached,
    detachedPadding,
    arrowPadding,
    overflowPadding,
  });

  const isEmpty: DerivedValue<boolean> = listbox.selectedValues.as((vals) => vals.length === 0);

  const open = (focusStrategy: "first" | "last" | boolean = true) => {
    if (isBlocked() || controlledOpen.get()) return;

    controlledOpen.setValue(true);

    if (controlledOpen.get()) {
      inClient(() => {
        popper.updatePosition();

        // Focus first/last or selected item
        const allItems = flattenNodes<SelectItemData<Option>, SelectSectionData<Option>>(
          unwrapValue(normalizedOptions),
        ).filter((i) => !i.disabled);

        if (allItems.length > 0) {
          const currentSelected = controlledKeys.get();
          let targetKey: string | undefined;

          if (currentSelected.length > 0) {
            targetKey = currentSelected[0];
          } else if (focusStrategy === "last") {
            targetKey = allItems[allItems.length - 1]?.value;
          } else {
            targetKey = allItems[0]?.value;
          }

          if (targetKey) {
            listbox.highlightValue(targetKey);
          }
        }

        listboxRef()?.focus();
      });
    }
  };

  const close = (restoreFocus = true) => {
    if (!controlledOpen.get()) return;

    controlledOpen.setValue(false);

    if (!controlledOpen.get() && restoreFocus) {
      inClient(() => {
        triggerRef()?.focus();
      });
    }
  };

  const toggle = (focusStrategy: "first" | "last" | boolean = true) => {
    if (controlledOpen.get()) {
      close();
    } else {
      open(focusStrategy);
    }
  };

  // Form Reset Listener (bypasses disabled/readOnly interaction guards via controlledKeys.reset)
  useFormResetListener(triggerRef, () => {
    if (!arraysEqual(controlledKeys.get(), defaultSelectedKeys)) {
      controlledKeys.reset();
      syncListboxToControlled();
    }
  });

  // Dismissal listeners (outside interaction & Escape key) via shared hooks
  const isClosed = mapReactive(controlledOpen.value, (o) => !o);

  inClient(() => {
    useInteractOutside(contentRef, {
      isDisabled: isClosed,
      shouldExcludeElement: (element) => contains(triggerRef(), element),
      onInteractOutside: (event) => {
        if (!event.defaultPrevented) {
          close(false);
        }
      },
    });

    useEscapeKeyDown({
      isDisabled: isClosed,
      onEscapeKeyDown: (event) => {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      },
    });
  });

  // Closed Trigger Keyboard Navigation (Typeahead & ArrowLeft / ArrowRight)
  let typeaheadBuffer = "";
  let typeaheadTimeout: ReturnType<typeof setTimeout> | null = null;

  const clearTypeaheadTimeout = () => {
    if (!isNull(typeaheadTimeout)) {
      clearTimeout(typeaheadTimeout);
      typeaheadTimeout = null;
    }
  };

  if (getComponentScope()) {
    onUnmounted(clearTypeaheadTimeout);
  }

  const handleTriggerKeyDown = (e: KeyboardEvent) => {
    if (isBlocked()) return;

    if (!controlledOpen.get()) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        open("first");
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        open("last");
        return;
      }

      // Single select closed arrow cycling
      if (!multiple && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        const allItems = flattenNodes<SelectItemData<Option>, SelectSectionData<Option>>(
          unwrapValue(normalizedOptions),
        ).filter((i) => !i.disabled);
        if (allItems.length === 0) return;

        const currentVal = controlledKeys.get()[0];
        const currentIndex = allItems.findIndex((i) => i.value === currentVal);

        let nextIndex: number;
        if (e.key === "ArrowLeft") {
          nextIndex = currentIndex <= 0 ? (shouldFocusWrap ? allItems.length - 1 : 0) : currentIndex - 1;
        } else {
          nextIndex =
            currentIndex >= allItems.length - 1 ? (shouldFocusWrap ? 0 : allItems.length - 1) : currentIndex + 1;
        }

        const nextItem = allItems[nextIndex];
        if (nextItem) {
          listbox.toggleOrSelect(nextItem.value);
        }
        return;
      }

      // Typeahead search while closed
      if (!disallowTypeAhead && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        clearTypeaheadTimeout();
        typeaheadBuffer += e.key.toLowerCase();
        inClient(() => {
          typeaheadTimeout = setTimeout(() => {
            typeaheadBuffer = "";
            typeaheadTimeout = null;
          }, 500);
        });

        const allItems = flattenNodes<SelectItemData<Option>, SelectSectionData<Option>>(
          unwrapValue(normalizedOptions),
        ).filter((i) => !i.disabled);
        const match = allItems.find((i) =>
          (i.textValue ?? String(i.label ?? i.value)).toLowerCase().startsWith(typeaheadBuffer),
        );
        if (match) {
          listbox.toggleOrSelect(match.value);
        }
      }
    }
  };

  const handleTriggerPointerDown = (e: PointerEvent) => {
    if (isBlocked()) return;
    if (e.pointerType !== "touch" && e.button === 0) {
      e.preventDefault();
      toggle();
    }
  };

  const handleTriggerClick = (e: MouseEvent) => {
    if (isBlocked()) return;
    // Handle touch activation or accessibility click without pointerdown
    const pointerType = "pointerType" in e ? (e as PointerEvent).pointerType : undefined;
    if (pointerType === "touch" || e.detail === 0) {
      toggle();
    }
  };

  const ariaLabelledBy: DerivedValue<string | undefined> = mergeValues(
    () => {
      const parts = [formControl.labelId(), registeredValueId()].filter(isTruthy);
      return parts.length > 0 ? parts.join(" ") : undefined;
    },
    { parents: [formControl.labelId, registeredValueId] },
  );

  const disclosureDataSet = createDisclosureDataSet(controlledOpen.value);
  const dataset = {
    ...formControl.dataset,
    ...disclosureDataSet,
  };

  return {
    id,
    triggerId,
    valueId,
    listboxId,
    labelId: formControl.labelId,
    descriptionId: formControl.descriptionId,
    errorMessageId: formControl.errorMessageId,
    registeredValueId,
    registerValueId,
    triggerRef,
    contentRef,
    listboxRef,
    isOpen: controlledOpen.value,
    open,
    close,
    toggle,
    isDisabled: formControl.isDisabled,
    isReadOnly: formControl.isReadOnly,
    isRequired: formControl.isRequired,
    isInvalid: formControl.isInvalid,
    isValid: formControl.isValid,
    validationState: formControl.validationState,
    isMultiple: multiple,
    name: formControl.name,
    placeholder,
    isEmpty,
    normalizedOptions,
    setSelectedValues,
    formControl,
    disclosureDataSet,
    dataset,
    listbox,
    popper,
    forceMount,
    portalTarget,
    ariaLabelledBy,
    ariaDescribedBy: formControl.ariaDescribedBy,
    closeOnSelection,
    handleTriggerKeyDown,
    handleTriggerPointerDown,
    handleTriggerClick,
  };
}
