import {
  createValue,
  type DerivedValue,
  getComponentScope,
  inClient,
  mergeValues,
  onUnmounted,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { useCombobox } from "../combobox/use-combobox.js";
import type { UseSearchOptions, UseSearchResult } from "./types.js";
import { isFn, isNull, isUndef } from "@fimbul-works/hvat";

/**
 * Headless state and logic coordinator for the Search component.
 * Specializes Combobox for external / async queries with debounced callbacks
 * and monotonic request-sequence protection against out-of-order async resolutions.
 */
export function useSearch<Option = unknown, OptGroup = unknown>(
  options: UseSearchOptions<Option, OptGroup>,
): UseSearchResult<Option> {
  const id = options.id ?? useId("Search");
  const isLoadingSuggestions: Value<boolean> = createValue<boolean>(false, { hydrate: false });
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let requestSeq = 0;

  const cancelPendingSearch = () => {
    requestSeq += 1;
    if (!isNull(debounceTimer)) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    isLoadingSuggestions(false);
  };

  const runAsyncQuery = (val: string, seq: number) => {
    const onInputChange = options.onInputChange;
    if (!onInputChange) {
      if (seq === requestSeq) {
        isLoadingSuggestions(false);
      }
      return;
    }

    try {
      const res = onInputChange(val);
      if (isFn(res?.then)) {
        const settle = () => {
          if (seq === requestSeq) {
            isLoadingSuggestions(false);
          }
        };
        res.then(settle, settle);
      } else if (seq === requestSeq) {
        isLoadingSuggestions(false);
      }
    } catch (err) {
      if (seq === requestSeq) {
        isLoadingSuggestions(false);
      }
      throw err;
    }
  };

  const handleDebouncedInputChange = (val: string) => {
    if (isUndef(options.onInputChange)) return;

    requestSeq += 1;
    const seq = requestSeq;

    if (!isNull(debounceTimer)) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    const ms = options.debounceOptionsMillisecond ?? 0;
    if (ms <= 0) {
      isLoadingSuggestions(true);
      runAsyncQuery(val, seq);
    } else {
      isLoadingSuggestions(true);
      inClient(() => {
        debounceTimer = setTimeout(() => {
          debounceTimer = null;
          if (seq !== requestSeq) return;
          runAsyncQuery(val, seq);
        }, ms);
      });
    }
  };

  if (getComponentScope()) {
    onUnmounted(cancelPendingSearch);
  }

  const combobox = useCombobox<Option, OptGroup>(
    {
      ...options,
      id,
      // Default noResetInputOnBlur = true so search queries persist on blur
      noResetInputOnBlur: options.noResetInputOnBlur ?? true,
      // By default Search allows opening when collection is empty to display NoResult
      allowsEmptyCollection: options.allowsEmptyCollection ?? true,
      // External filtering when onInputChange is provided; local built-in filtering otherwise
      defaultFilter: options.onInputChange ? () => true : undefined,
      onInputChange: handleDebouncedInputChange,
    },
    {
      onSelectionCommit: cancelPendingSearch,
      skipInputChangeOnSelect: true,
    },
  );

  const noResult: DerivedValue<boolean> = mergeValues(
    () => !isLoadingSuggestions() && combobox.displayedOptions().length === 0,
    { parents: [isLoadingSuggestions, combobox.displayedOptions] },
  );

  return {
    ...combobox,
    isLoadingSuggestions,
    noResult,
  };
}
