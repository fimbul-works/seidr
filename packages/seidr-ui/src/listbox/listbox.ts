import { isArr, isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createListbox } from "./create-listbox.js";
import type { ListboxProps, ListboxRootProps } from "./types.js";

/**
 * All-in-One Listbox component factory (Tier 1).
 */
function ListboxFactory<T extends keyof SeidrElementTagNameMap = "ul">(
  props: ListboxProps<T> = {} as ListboxProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    as = "ul" as T,
    items,
    children,
    selectionMode,
    value,
    defaultValue,
    onChange,
    onValueChange,
    disallowEmptySelection,
    shouldFocusWrap,
    shouldFocusOnHover,
    shouldUseVirtualFocus,
    orientation,
    disabled,
    disallowTypeAhead,
    autoFocus,
    rootProps,
    itemProps,
    indicator = "✓",
    id,
    ...rest
  } = props;

  const lb = createListbox({
    id,
    selectionMode,
    value,
    defaultValue,
    onChange,
    onValueChange,
    disallowEmptySelection,
    shouldFocusWrap,
    shouldFocusOnHover,
    shouldUseVirtualFocus,
    orientation,
    disabled,
    disallowTypeAhead,
    autoFocus,
  });

  const content: SeidrChild[] = [];

  if (items) {
    content.push(
      lb.List(items, {
        indicator,
        itemProps,
      }),
    );
  }

  if (!isUndef(children)) {
    if (isArr(children)) {
      content.push(...children);
    } else {
      content.push(children);
    }
  }

  return lb.Root({ as, ...rootProps, ...rest } as Omit<ListboxRootProps<T>, "instance">, content);
}

/**
 * Accessible Listbox component (`role="listbox"`, Tier 1).
 */
export const Listbox = createComponent(ListboxFactory, "Listbox");
