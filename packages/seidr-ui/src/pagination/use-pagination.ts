import { createRef, isValue, unwrapValue } from "@fimbul-works/seidr";
import { createControlledValue } from "../utils/controlled.js";
import { combineReactive, mapReactive, toReadOnlyReactive } from "../utils/reactive.js";
import type { UsePaginationOptions, UsePaginationResult } from "./types.js";
import { calculatePaginationTokens } from "./utils.js";

function clampPage(page: number, totalCount: number): number {
  const total = Math.max(1, totalCount);
  return Math.min(Math.max(1, page), total);
}

/**
 * Headless hook managing pagination state, active page clamping,
 * previous/next navigation, and token generation for pages and ellipses.
 */
export function usePagination(options: UsePaginationOptions = {}): UsePaginationResult {
  const count = options.count ?? 1;
  const siblingCount = options.siblingCount ?? 1;
  const showFirst = options.showFirst ?? true;
  const showLast = options.showLast ?? true;
  const fixedItems = options.fixedItems ?? false;
  const disabled = options.disabled ?? false;

  const isDisabled = mapReactive(disabled, Boolean);

  const pageControl = createControlledValue<number>({
    value: options.page,
    defaultValue: clampPage(options.defaultPage ?? 1, unwrapValue(count)),
    onChange: options.onPageChange,
    isBlocked: () => Boolean(unwrapValue(isDisabled)),
  });

  if (isValue(count)) {
    count.watch((newCount) => {
      const total = Math.max(1, newCount);
      if (pageControl.get() > total) {
        pageControl.reset(total);
      }
    });
  }

  const rootRef = createRef<HTMLElement>();

  const setPage = (nextPage: number) => {
    const clamped = clampPage(nextPage, unwrapValue(count));
    pageControl.setValue(clamped);
  };

  const previous = () => {
    setPage(pageControl.get() - 1);
  };

  const next = () => {
    setPage(pageControl.get() + 1);
  };

  const isPreviousDisabled = combineReactive(
    [isDisabled, pageControl.value],
    () => Boolean(unwrapValue(isDisabled)) || pageControl.get() <= 1,
  );

  const isNextDisabled = combineReactive(
    [isDisabled, pageControl.value, count],
    () => Boolean(unwrapValue(isDisabled)) || pageControl.get() >= Math.max(1, unwrapValue(count)),
  );

  const tokens = combineReactive([count, pageControl.value, siblingCount, showFirst, showLast, fixedItems], () =>
    calculatePaginationTokens({
      count: unwrapValue(count),
      page: pageControl.get(),
      siblingCount: unwrapValue(siblingCount),
      showFirst: unwrapValue(showFirst),
      showLast: unwrapValue(showLast),
      fixedItems: unwrapValue(fixedItems),
    }),
  );

  return {
    page: toReadOnlyReactive(pageControl.value),
    count,
    setPage,
    previous,
    next,
    isPreviousDisabled,
    isNextDisabled,
    isDisabled,
    tokens,
    rootRef,
  };
}
