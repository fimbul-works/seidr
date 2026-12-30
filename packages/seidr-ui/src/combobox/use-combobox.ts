import { isArr, isClass, isFn, isNullish, isNum, isObj, isStr, isUndef } from "@fimbul-works/hvat";
import {
  createRef,
  createValue,
  type DerivedValue,
  inClient,
  isValue,
  mergeValues,
  type ObservableValue,
  onUnmounted,
  type ReactiveValue,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useEscapeKeyDown } from "../hooks/use-escape-keydown.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { useListbox } from "../listbox/use-listbox.js";
import { usePopper } from "../popper/use-popper.js";
import { flattenNodes, isCollectionSection } from "../utils/collection.js";
import { createControlledValue } from "../utils/controlled.js";
import { createDisclosureDataSet } from "../utils/dataset.js";
import { containsComposed } from "../utils/dom.js";
import { combineReactive, mapReactive } from "../utils/reactive.js";
import type {
  ComboboxDataSet,
  ComboboxFilter,
  ComboboxItemData,
  ComboboxNode,
  ComboboxSectionData,
  ComboboxTriggerMode,
  UseComboboxOptions,
  UseComboboxResult,
} from "./types.js";

/**
 * Internal hooks used by specialized wrappers (such as `useSearch`) that compose `useCombobox`.
 * Not exported from the public `combobox/index.ts` barrel.
 */
export interface UseComboboxInternalConfig {
  /** Called when an option selection is committed (before syncing input text). */
  onSelectionCommit?: () => void;
  /** When `true`, syncing input text after selection or reset does not invoke `options.onInputChange`. */
  skipInputChangeOnSelect?: boolean;
}

const getItemValue = (v: unknown): string => {
  if (isObj(v) && "value" in v) {
    return String((v as Record<string, unknown>).value);
  }
  return String(v);
};

const normalizeSelection = (raw: unknown): string[] => {
  if (isNullish(raw)) return [];
  if (isArr(raw)) return raw.map(getItemValue);
  if (isClass(raw, Set)) return Array.from(raw, getItemValue);
  if (isStr(raw)) return raw === "" ? [] : [raw];
  return [getItemValue(raw)];
};

const getItemText = <Option>(item: ComboboxItemData<Option>): string => {
  if (!isUndef(item.textValue)) {
    return item.textValue;
  }
  if (isStr(item.label) || isNum(item.label)) {
    return String(item.label);
  }
  return item.value;
};

const arraysEqual = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((val, idx) => val === b[idx]);

export function useCombobox<Option = unknown, OptGroup = unknown>(
  options: UseComboboxOptions<Option, OptGroup>,
  internalConfig?: UseComboboxInternalConfig,
): UseComboboxResult<Option> {
  const id = options.id ?? useId("Combobox");
  const controlId = `${id}-control`;
  const inputId = `${id}-input`;
  const triggerId = `${id}-trigger`;
  const listboxId = `${id}-listbox`;

  const controlRef = createRef<HTMLElement>();
  const inputRef = createRef<HTMLInputElement>();
  const triggerRef = createRef<HTMLElement>();
  const contentRef = createRef<HTMLElement>();
  const listboxRef = createRef<HTMLElement>();

  const formControl = useFormControl({
    id,
    name: options.name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
    fieldId: inputId,
  });

  const isBlocked = () => unwrapValue(formControl.isDisabled) || unwrapValue(formControl.isReadOnly);

  const triggerMode: ComboboxTriggerMode = options.triggerMode ?? "input";
  const multiple = Boolean(options.multiple);
  const closeOnSelection = options.closeOnSelection ?? !multiple;
  const removeOnBackspace = options.removeOnBackspace ?? true;
  const allowsEmptyCollection = Boolean(options.allowsEmptyCollection);
  const disallowEmptySelection = Boolean(options.disallowEmptySelection);
  const shouldFocusWrap = options.shouldFocusWrap ?? true;
  const placeholder = options.placeholder;
  const onOpenChange = options.onOpenChange;

  const defaultFilter: ComboboxFilter<Option> = options.defaultFilter ?? "contains";

  const filterFn = (item: ComboboxItemData<Option>, query: string): boolean => {
    if (isFn(defaultFilter)) {
      return defaultFilter(item, query);
    }
    const text = getItemText(item).toLowerCase();
    switch (defaultFilter) {
      case "startsWith":
        return text.startsWith(query);
      case "endsWith":
        return text.endsWith(query);
      default:
        return text.includes(query);
    }
  };

  const filterNodes = (nodes: readonly ComboboxNode<Option>[], query: string): ComboboxNode<Option>[] => {
    const lower = query.toLowerCase().trim();
    if (!lower) return [...nodes];

    const res: ComboboxNode<Option>[] = [];
    for (const n of nodes) {
      if (isCollectionSection(n)) {
        const sec = n as ComboboxSectionData<Option>;
        const matching = sec.items.filter((item) => filterFn(item, lower));
        if (matching.length > 0) {
          res.push({ ...sec, items: matching });
        }
      } else {
        const item = n as ComboboxItemData<Option>;
        if (filterFn(item, lower)) {
          res.push(item);
        }
      }
    }
    return res;
  };

  // Popper settings
  const {
    placement = "bottom-start",
    gutter = 8,
    sameWidth = true,
    shift = 0,
    flip = true,
    slide = true,
    overlap = false,
    fitViewport = true,
    hideWhenDetached = false,
    detachedPadding = 0,
    arrowPadding = 4,
    overflowPadding = 8,
  } = options;

  // Options State (reuses existing observable via .as(); keeps static arrays unwrapped)
  const rawOptions = options.options;
  const allOptions: ReactiveValue<readonly ComboboxNode<Option>[]> = isFn(rawOptions)
    ? rawOptions.as((v) => v ?? [])
    : (rawOptions ?? []);

  // Controlled / uncontrolled selection state via createControlledValue
  const externalValue = options.value;
  const valueControl = createControlledValue<unknown>({
    value: isUndef(externalValue) ? undefined : externalValue,
    defaultValue: options.defaultValue ?? (multiple ? [] : null),
    isBlocked,
    onChange: (nextVal) => {
      options.onChange?.((nextVal ?? null) as Option | string | (Option | string)[] | null);
    },
  });

  const selectedValues: ReactiveValue<string[]> = isValue<unknown>(valueControl.value)
    ? valueControl.value.as((v) => normalizeSelection(v))
    : normalizeSelection(valueControl.get());
  const getSelectedValues = (): string[] => unwrapValue(selectedValues);

  const selectedOptions: ReactiveValue<ComboboxItemData<Option>[]> = combineReactive(
    [selectedValues, allOptions],
    () => {
      const vals = getSelectedValues();
      const allItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(
        unwrapValue(allOptions) ?? [],
      );
      return vals
        .map((v) => allItems.find((i) => i.value === v))
        .filter((i): i is ComboboxItemData<Option> => !isUndef(i));
    },
  );

  // Compute initial uncontrolled input value
  let defaultInputVal = options.defaultInputValue ?? "";
  if (!multiple && isUndef(options.defaultInputValue) && isUndef(options.inputValue)) {
    const initialItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(
      unwrapValue(allOptions) ?? [],
    );
    const initialKey = getSelectedValues()[0];
    const matchingFirst = !isUndef(initialKey) ? initialItems.find((i) => i.value === initialKey) : undefined;
    if (matchingFirst) {
      defaultInputVal = getItemText(matchingFirst);
    }
  }

  // Controlled / uncontrolled input text state via createControlledValue
  let suppressInputChangeCallback = false;
  const inputControl = createControlledValue<string>({
    value: options.inputValue,
    defaultValue: defaultInputVal,
    onChange: (nextVal) => {
      if (!suppressInputChangeCallback) {
        options.onInputChange?.(nextVal);
      }
    },
  });

  const inputValue: ReactiveValue<string> = inputControl.value;

  const syncDomInputValue = (val: string) => {
    const inputEl = inputRef();
    if (inputEl && inputEl.value !== val) {
      inputEl.value = val;
    }
  };

  if (isValue(inputValue)) {
    inputValue.watch(syncDomInputValue);
  }
  inputRef.bind((el) => {
    if (el) {
      const current = inputControl.get();
      if (el.value !== current) {
        el.value = current;
      }
    }
  });

  const setInputValue = (value: string) => {
    inputControl.setValue(value);
    syncDomInputValue(inputControl.get());
  };

  const resolveSelectionText = (keys: readonly string[]): string => {
    if (multiple) return "";
    const firstKey = keys[0];
    if (isUndef(firstKey)) return "";
    const allItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(
      unwrapValue(allOptions) ?? [],
    );
    const match = allItems.find((i) => i.value === firstKey);
    return match ? getItemText(match) : firstKey;
  };

  const syncInputToKeys = (keys: readonly string[], silent = false) => {
    const nextText = resolveSelectionText(keys);
    if (silent) {
      suppressInputChangeCallback = true;
      try {
        inputControl.setValue(nextText);
      } finally {
        suppressInputChangeCallback = false;
      }
    } else {
      inputControl.setValue(nextText);
    }
    syncDomInputValue(inputControl.get());
  };

  const syncInputToSelection = (silent = false) => {
    syncInputToKeys(getSelectedValues(), silent);
  };

  const resetInputValue = () => {
    if (options.noResetInputOnBlur) return;
    syncInputToSelection(Boolean(internalConfig?.skipInputChangeOnSelect));
  };

  // Filtered display options
  const showAllOptions: Value<boolean> = createValue<boolean>(false, { hydrate: false });

  const displayedOptionsParents: ObservableValue[] = [showAllOptions];
  if (isValue(allOptions)) displayedOptionsParents.push(allOptions);
  if (isValue(inputValue)) displayedOptionsParents.push(inputValue);

  const displayedOptions: DerivedValue<readonly ComboboxNode<Option>[]> = mergeValues(
    () => {
      const nodes = unwrapValue(allOptions) ?? [];
      const query = unwrapValue(inputValue);
      const showAll = showAllOptions();
      if (showAll || !query) {
        return nodes;
      }
      return filterNodes(nodes, query);
    },
    { parents: displayedOptionsParents },
  );

  // Controlled / uncontrolled open state via createControlledValue
  let lastOpenTriggerMode: ComboboxTriggerMode | undefined;
  const openControl = createControlledValue<boolean>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onChange: (nextOpen) => {
      onOpenChange?.(nextOpen, nextOpen ? lastOpenTriggerMode : undefined);
    },
  });

  const isOpen: ReactiveValue<boolean> = openControl.value;

  const disclosureDataSet = createDisclosureDataSet(isOpen, formControl.isDisabled);
  const dataset: ComboboxDataSet = {
    dataExpanded: disclosureDataSet.dataExpanded,
    dataClosed: disclosureDataSet.dataClosed,
    ...formControl.dataset,
  };

  const popper = usePopper({
    anchorRef: controlRef,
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

  if (isValue(selectedValues)) {
    selectedValues.watch((next) => {
      if (multiple) {
        if (options.noResetInputOnBlur) return;
        syncInputToKeys(next, Boolean(internalConfig?.skipInputChangeOnSelect));
      } else {
        if (options.noResetInputOnBlur && next.length === 0) return;
        syncInputToKeys(next, Boolean(internalConfig?.skipInputChangeOnSelect));
      }
    });
  }

  const resolveEmitValue = (keys: string[]): Option | string | (Option | string)[] | null => {
    const allItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(unwrapValue(allOptions) ?? []);
    if (multiple) {
      return keys.map((k) => {
        const found = allItems.find((i) => i.value === k);
        return found?.rawValue ?? k;
      });
    }
    const firstKey = keys[0];
    if (isUndef(firstKey)) return null;
    const found = allItems.find((i) => i.value === firstKey);
    return found?.rawValue ?? firstKey;
  };

  const commitSelection = (nextKeys: string[]) => {
    const emitVal = resolveEmitValue(nextKeys);
    valueControl.setValue(emitVal);
  };

  let isUnmounted = false;
  onUnmounted(() => {
    isUnmounted = true;
  });

  if (isValue(allOptions)) {
    allOptions.watch((nextNodes) => {
      if (isUnmounted) return;
      const currentSelected = getSelectedValues();
      if (currentSelected.length === 0) return;

      const availableItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(nextNodes ?? []);
      const availableKeys = new Set(availableItems.map((i) => i.value));
      const remaining = currentSelected.filter((key) => availableKeys.has(key));

      if (remaining.length !== currentSelected.length) {
        if (disallowEmptySelection && remaining.length === 0) return;
        commitSelection(remaining);
        syncInputToKeys(remaining, Boolean(internalConfig?.skipInputChangeOnSelect));
      }
    });
  }

  const listbox = useListbox({
    id: listboxId,
    selectionMode: multiple ? "multiple" : "single",
    disallowEmptySelection,
    shouldFocusWrap,
    shouldFocusOnHover: true,
    shouldUseVirtualFocus: true,
    disallowTypeAhead: true,
    disabled: formControl.isDisabled,
    value: selectedValues,
    onChange: (valOrVals: string | string[] | null) => {
      if (isBlocked()) {
        return;
      }

      const vals = isNullish(valOrVals) ? [] : isArr(valOrVals) ? valOrVals : [valOrVals];
      internalConfig?.onSelectionCommit?.();
      commitSelection(vals);

      if (closeOnSelection && vals.length > 0) {
        close();
      }

      syncInputToSelection(Boolean(internalConfig?.skipInputChangeOnSelect));

      inClient(() => {
        const inputEl = inputRef();
        if (inputEl) {
          inputEl.setSelectionRange?.(inputEl.value.length, inputEl.value.length);
          inputEl.focus();
        }
      });
    },
  });

  // React to external controlled open changes
  if (isValue(isOpen)) {
    isOpen.watch((nextOpen) => {
      if (nextOpen) {
        inClient(() => {
          popper.updatePosition();
        });
      } else {
        listbox.highlightValue(null);
      }
    });
  }

  const activeDescendantId: DerivedValue<string | undefined> = mergeValues(
    () => (unwrapValue(isOpen) ? listbox.activeDescendantId() : undefined),
    { parents: isValue(isOpen) ? [isOpen, listbox.activeDescendantId] : [listbox.activeDescendantId] },
  );

  const isEmpty: ReactiveValue<boolean> = mapReactive(selectedValues, (vals) => vals.length === 0);

  const open = (focusStrategy: "first" | "last" | boolean = true, openMode?: ComboboxTriggerMode) => {
    if (isBlocked()) return;
    if (triggerMode === "manual" && openMode !== "manual") return;

    if (openMode === "manual") {
      showAllOptions(true);
    }

    const availableNodes = displayedOptions();
    if (availableNodes.length === 0 && !allowsEmptyCollection) {
      return;
    }

    lastOpenTriggerMode = openMode;
    openControl.setValue(true);

    if (!openControl.get()) {
      return;
    }

    inClient(() => {
      popper.updatePosition();

      const allItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(displayedOptions()).filter(
        (i) => !i.disabled,
      );
      if (allItems.length > 0) {
        const currentSelected = getSelectedValues();
        let targetKey: string | undefined;

        if (currentSelected.length > 0 && allItems.some((i) => i.value === currentSelected[0])) {
          targetKey = currentSelected[0];
        } else if (focusStrategy === "last") {
          targetKey = allItems[allItems.length - 1]?.value;
        } else if (focusStrategy === "first" || focusStrategy === true) {
          targetKey = allItems[0]?.value;
        }

        if (targetKey) {
          listbox.highlightValue(targetKey);
        }
      }
    });
  };

  const close = () => {
    if (!openControl.get()) return;

    lastOpenTriggerMode = undefined;
    openControl.setValue(false);
    listbox.highlightValue(null);
  };

  const toggle = (focusStrategy: "first" | "last" | boolean = true, openMode?: ComboboxTriggerMode) => {
    if (openControl.get()) {
      close();
    } else {
      open(focusStrategy, openMode);
    }
  };

  const setSelectedValues = (nextKeys: string[]) => {
    if (isBlocked()) return;
    const effective = multiple ? nextKeys : nextKeys.slice(0, 1);
    if (disallowEmptySelection && effective.length === 0) return;
    if (arraysEqual(getSelectedValues(), effective)) return;
    internalConfig?.onSelectionCommit?.();
    commitSelection(effective);
    syncInputToSelection(Boolean(internalConfig?.skipInputChangeOnSelect));
  };

  const remove = (optionOrValue: ComboboxItemData<Option> | string) => {
    if (isBlocked()) return;
    const valToRemove = isStr(optionOrValue) ? optionOrValue : optionOrValue.value;
    const current = getSelectedValues();
    const next = current.filter((v) => v !== valToRemove);
    if (disallowEmptySelection && next.length === 0) return;
    if (arraysEqual(current, next)) return;
    commitSelection(next);
  };

  const clear = () => {
    if (isBlocked() || disallowEmptySelection) return;
    if (getSelectedValues().length === 0) {
      resetInputValue();
      return;
    }
    commitSelection([]);
    resetInputValue();
  };

  // Form Reset Listener (bypasses disabled/readOnly user interaction guards)
  useFormResetListener(inputRef, () => {
    valueControl.reset();
    suppressInputChangeCallback = Boolean(internalConfig?.skipInputChangeOnSelect);
    try {
      inputControl.reset(defaultInputVal);
    } finally {
      suppressInputChangeCallback = false;
    }
    syncDomInputValue(inputControl.get());
  });

  // Dismissal listeners (pointerdown/focus outside + Escape)
  const isDismissDisabled = mapReactive(isOpen, (o) => !o);

  inClient(() => {
    useInteractOutside(contentRef, {
      isDisabled: isDismissDisabled,
      shouldExcludeElement: (el) => containsComposed(controlRef(), el),
      onInteractOutside: () => {
        close();
        resetInputValue();
      },
    });

    useEscapeKeyDown({
      isDisabled: isDismissDisabled,
      onEscapeKeyDown: (e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
        resetInputValue();
      },
    });
  });

  // Input & Trigger Event Handlers
  const handleInput = (e: Event) => {
    if (isBlocked()) {
      syncDomInputValue(inputControl.get());
      return;
    }
    const target = e.target as HTMLInputElement;
    const nextVal = target.value;

    showAllOptions(false);
    setInputValue(nextVal);

    // If single selection uncontrolled, typing empty clears selection
    if (nextVal === "" && !multiple && !disallowEmptySelection && isUndef(options.value)) {
      if (getSelectedValues().length > 0) {
        commitSelection([]);
      }
    }

    if (openControl.get()) {
      if (displayedOptions().length === 0 && !allowsEmptyCollection) {
        close();
      }
    } else if (displayedOptions().length > 0 || allowsEmptyCollection) {
      open(false, "input");
    }
  };

  const handleInputKeyDown = (e: KeyboardEvent) => {
    if (isBlocked()) return;

    switch (e.key) {
      case "Enter":
        if (openControl.get()) {
          e.preventDefault();
          const highlighted = listbox.highlightedValue();
          if (!isNullish(highlighted)) {
            listbox.toggleOrSelect(highlighted);
          }
        }
        break;

      case "Tab":
        if (openControl.get()) {
          close();
          resetInputValue();
        }
        break;

      case "Escape":
        if (openControl.get()) {
          e.preventDefault();
          e.stopPropagation();
          close();
          resetInputValue();
        } else {
          setInputValue("");
        }
        break;

      case "ArrowDown":
        if (!openControl.get()) {
          e.preventDefault();
          open(e.altKey ? false : "first", "manual");
        } else {
          listbox.handleRootKeyDown(e);
        }
        break;

      case "ArrowUp":
        if (!openControl.get()) {
          e.preventDefault();
          open("last", "manual");
        } else if (e.altKey) {
          e.preventDefault();
          close();
          resetInputValue();
        } else {
          listbox.handleRootKeyDown(e);
        }
        break;

      case "Backspace":
        if (removeOnBackspace && multiple && inputControl.get() === "") {
          const current = getSelectedValues();
          if (current.length > 0) {
            const lastVal = current[current.length - 1];
            if (!isUndef(lastVal)) {
              remove(lastVal);
            }
          }
        }
        break;
    }
  };

  const handleInputFocus = (_e: FocusEvent) => {
    if (isBlocked()) return;
    if (triggerMode === "focus" && !openControl.get()) {
      open(false, "focus");
    }
  };

  const handleInputBlur = (e: FocusEvent) => {
    const related = e.relatedTarget as Node | null;
    if (related && (containsComposed(controlRef(), related) || containsComposed(contentRef(), related))) {
      return;
    }

    if (openControl.get()) {
      close();
    }
    resetInputValue();
  };

  const handleInputClick = (_e: MouseEvent) => {
    if (isBlocked()) return;
    if (triggerMode === "focus" && !openControl.get()) {
      open(false, "focus");
    }
  };

  const handleTriggerPointerDown = (e: PointerEvent) => {
    if (isBlocked()) return;
    // Prevent trigger button from stealing focus from input
    e.preventDefault();
    toggle(false, "manual");
  };

  const handleTriggerClick = (_e: MouseEvent) => {
    if (isBlocked()) return;
    inputRef()?.focus();
  };

  return {
    id,
    controlId,
    inputId,
    triggerId,
    listboxId,
    labelId: formControl.labelId,
    descriptionId: formControl.descriptionId,
    errorMessageId: formControl.errorMessageId,
    controlRef,
    inputRef,
    triggerRef,
    contentRef,
    listboxRef,
    isOpen,
    open,
    close,
    toggle,
    inputValue,
    setInputValue,
    resetInputValue,
    isDisabled: formControl.isDisabled,
    isReadOnly: formControl.isReadOnly,
    isRequired: formControl.isRequired,
    isMultiple: multiple,
    name: formControl.name,
    validationState: formControl.validationState,
    formControl,
    disclosureDataSet,
    dataset,
    placeholder,
    isEmpty,
    allOptions,
    displayedOptions,
    selectedOptions,
    setSelectedValues,
    remove,
    clear,
    listbox,
    popper,
    portalTarget: options.portalTarget,
    activeDescendantId,
    handleInput,
    handleInputKeyDown,
    handleInputFocus,
    handleInputBlur,
    handleInputClick,
    handleTriggerPointerDown,
    handleTriggerClick,
  };
}
