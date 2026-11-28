import { isArr, isObj, isStr } from "@fimbul-works/hvat";
import {
  createRef,
  createValue,
  type DerivedValue,
  inClient,
  isObservable,
  isValue,
  mergeValues,
  type ObservableValue,
  type ReactiveValue,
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
import { mapReactive } from "../utils/reactive.js";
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
  if (raw === undefined || raw === null) return [];
  if (isArr(raw)) return raw.map(getItemValue);
  if (raw instanceof Set) return Array.from(raw, getItemValue);
  if (isStr(raw)) return raw === "" ? [] : [raw];
  return [getItemValue(raw)];
};

const getItemText = <Option>(item: ComboboxItemData<Option>): string => {
  if (item.textValue !== undefined) {
    return item.textValue;
  }
  if (isStr(item.label) || typeof item.label === "number") {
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

  const isBlocked = () => formControl.isDisabled() || formControl.isReadOnly();

  const triggerMode: ComboboxTriggerMode = options.triggerMode ?? "input";
  const multiple = Boolean(options.multiple);
  const closeOnSelection = options.closeOnSelection ?? !multiple;
  const removeOnBackspace = options.removeOnBackspace ?? true;
  const allowsEmptyCollection = Boolean(options.allowsEmptyCollection);
  const disallowEmptySelection = Boolean(options.disallowEmptySelection);
  const shouldFocusWrap = options.shouldFocusWrap ?? true;
  const forceMount: ReactiveValue<boolean> = options.forceMount ?? false;
  const placeholder = options.placeholder;
  const onOpenChange = options.onOpenChange;

  const defaultFilter: ComboboxFilter<Option> = options.defaultFilter ?? "contains";

  const filterFn = (item: ComboboxItemData<Option>, query: string): boolean => {
    if (typeof defaultFilter === "function") {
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

  // Options State (reuses existing observable without wrapping; read-only Value when static)
  const rawOptions = options.options;
  const allOptions: ObservableValue<readonly ComboboxNode<Option>[]> =
    typeof rawOptions !== "function"
      ? createValue<readonly ComboboxNode<Option>[]>(rawOptions ?? [], { hydrate: false, readOnly: true })
      : isValue<readonly ComboboxNode<Option>[]>(rawOptions)
        ? rawOptions
        : mergeValues(() => rawOptions() ?? [], { parents: [rawOptions] });

  // Controlled / uncontrolled selection state via createControlledValue
  const externalValue = options.value;
  const valueControl = createControlledValue<unknown>({
    value:
      externalValue === undefined
        ? undefined
        : isValue<unknown>(externalValue)
          ? externalValue
          : isObservable<unknown>(externalValue)
            ? mergeValues<unknown>(() => externalValue(), { parents: [externalValue] })
            : externalValue,
    defaultValue: options.defaultValue ?? (multiple ? [] : null),
    isBlocked,
    onChange: (nextVal) => {
      options.onChange?.((nextVal ?? null) as Option | string | (Option | string)[] | null);
    },
  });

  const selectedValues: DerivedValue<string[]> = mergeValues(() => normalizeSelection(valueControl.get()), {
    parents: isObservable(valueControl.value) ? [valueControl.value] : [],
  });

  const selectedOptions: DerivedValue<ComboboxItemData<Option>[]> = mergeValues(
    () => {
      const vals = selectedValues();
      const allItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(allOptions() ?? []);
      return vals
        .map((v) => allItems.find((i) => i.value === v))
        .filter((i): i is ComboboxItemData<Option> => i !== undefined);
    },
    { parents: [selectedValues, allOptions] },
  );

  // Compute initial uncontrolled input value
  let defaultInputVal = options.defaultInputValue ?? "";
  if (!multiple && options.defaultInputValue === undefined && options.inputValue === undefined) {
    const initialItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(allOptions() ?? []);
    const initialKey = selectedValues()[0];
    const matchingFirst = initialKey !== undefined ? initialItems.find((i) => i.value === initialKey) : undefined;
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

  const inputValue: ObservableValue<string> = isObservable<string>(inputControl.value)
    ? inputControl.value
    : createValue<string>(inputControl.value, { hydrate: false, readOnly: true });

  const syncDomInputValue = (val: string) => {
    const inputEl = inputRef();
    if (inputEl && inputEl.value !== val) {
      inputEl.value = val;
    }
  };

  inputValue.watch(syncDomInputValue);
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

  const syncInputToSelection = (silent = false) => {
    const nextText = multiple
      ? ""
      : (() => {
          const sel = selectedOptions()[0];
          return sel ? getItemText(sel) : "";
        })();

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

  const resetInputValue = () => {
    if (options.noResetInputOnBlur) return;
    syncInputToSelection(Boolean(internalConfig?.skipInputChangeOnSelect));
  };

  // Filtered display options
  const showAllOptions: Value<boolean> = createValue<boolean>(false, { hydrate: false });

  const displayedOptions: DerivedValue<readonly ComboboxNode<Option>[]> = mergeValues(
    () => {
      const nodes = allOptions() ?? [];
      const query = inputValue();
      const showAll = showAllOptions();
      if (showAll || !query) {
        return nodes;
      }
      return filterNodes(nodes, query);
    },
    { parents: [allOptions, inputValue, showAllOptions] },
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

  const isOpen: ObservableValue<boolean> = isObservable<boolean>(openControl.value)
    ? openControl.value
    : createValue<boolean>(openControl.value, { hydrate: false, readOnly: true });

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

  const listboxValueMirror: Value<string[]> = createValue<string[]>(selectedValues(), { hydrate: false });
  selectedValues.watch((next) => {
    listboxValueMirror(next);
  });

  const resolveEmitValue = (keys: string[]): Option | string | (Option | string)[] | null => {
    const allItems = flattenNodes<ComboboxItemData<Option>, ComboboxSectionData<Option>>(allOptions() ?? []);
    if (multiple) {
      return keys.map((k) => {
        const found = allItems.find((i) => i.value === k);
        return found && found.rawValue !== undefined ? found.rawValue : k;
      });
    }
    const firstKey = keys[0];
    if (firstKey === undefined) return null;
    const found = allItems.find((i) => i.value === firstKey);
    return found && found.rawValue !== undefined ? found.rawValue : firstKey;
  };

  const commitSelection = (nextKeys: string[]) => {
    const emitVal = resolveEmitValue(nextKeys);
    valueControl.setValue(emitVal);
    // Re-sync mirror in case controlled value did not accept the mutation
    listboxValueMirror(selectedValues());
  };

  const listbox = useListbox({
    id: listboxId,
    selectionMode: multiple ? "multiple" : "single",
    disallowEmptySelection,
    shouldFocusWrap,
    shouldFocusOnHover: true,
    shouldUseVirtualFocus: true,
    disallowTypeAhead: true,
    disabled: formControl.isDisabled,
    value: listboxValueMirror,
    onChange: (valOrVals: string | string[] | null) => {
      if (isBlocked()) {
        listboxValueMirror(selectedValues());
        return;
      }

      const vals = valOrVals === null ? [] : isArr(valOrVals) ? valOrVals : [valOrVals];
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
  isOpen.watch((nextOpen) => {
    if (nextOpen) {
      inClient(() => {
        popper.updatePosition();
      });
    } else {
      listbox.highlightValue(null);
    }
  });

  const activeDescendantId: DerivedValue<string | undefined> = mergeValues(
    () => (isOpen() ? listbox.activeDescendantId() : undefined),
    { parents: [isOpen, listbox.activeDescendantId] },
  );

  const isEmpty: DerivedValue<boolean> = selectedValues.as((vals) => vals.length === 0);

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
        const currentSelected = selectedValues();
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
    if (arraysEqual(selectedValues(), effective)) return;
    internalConfig?.onSelectionCommit?.();
    commitSelection(effective);
    syncInputToSelection(Boolean(internalConfig?.skipInputChangeOnSelect));
  };

  const remove = (optionOrValue: ComboboxItemData<Option> | string) => {
    if (isBlocked()) return;
    const valToRemove = isStr(optionOrValue) ? optionOrValue : optionOrValue.value;
    const current = selectedValues();
    const next = current.filter((v) => v !== valToRemove);
    if (disallowEmptySelection && next.length === 0) return;
    if (arraysEqual(current, next)) return;
    commitSelection(next);
  };

  const clear = () => {
    if (isBlocked() || disallowEmptySelection) return;
    if (selectedValues().length === 0) {
      resetInputValue();
      return;
    }
    commitSelection([]);
    resetInputValue();
  };

  // Form Reset Listener (bypasses disabled/readOnly user interaction guards)
  useFormResetListener(inputRef, () => {
    valueControl.reset();
    listboxValueMirror(selectedValues());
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
    if (nextVal === "" && !multiple && !disallowEmptySelection && options.value === undefined) {
      if (selectedValues().length > 0) {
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
          if (highlighted !== null) {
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
          const current = selectedValues();
          if (current.length > 0) {
            const lastVal = current[current.length - 1];
            if (lastVal !== undefined) {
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
    forceMount,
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
