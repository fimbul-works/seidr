import { isNull, isUndef } from "@fimbul-works/hvat";
import { createComponent, type ReactiveValue, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createToggleGroup } from "./create-toggle-group.js";
import type { ToggleGroupItemData, ToggleGroupProps, ToggleGroupRootProps, UseToggleGroupOptions } from "./types.js";

/**
 * Unified all-in-one ToggleGroup component (Tier 1).
 * Coordinates a group of toggle buttons with single or multiple selection models.
 */
export const ToggleGroup = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(props: ToggleGroupProps<T> = {} as ToggleGroupProps<T>) => {
    let options: UseToggleGroupOptions;
    let items: ReactiveValue<ToggleGroupItemData[]> | undefined;
    let rootProps: Omit<ToggleGroupRootProps<T>, "instance"> | undefined;
    let children: SeidrChild;
    let asTag: T;
    let rest: Omit<ToggleGroupRootProps<T>, "instance">;

    if (props.multiple) {
      const {
        id,
        orientation = "horizontal",
        multiple,
        value,
        defaultValue,
        onChange,
        disabled,
        disallowEmptySelection,
        loop,
        as = "div" as T,
        items: itemsProp,
        rootProps: rootPropsProp,
        children: childrenProp,
        ...domRest
      } = props;
      options = {
        id,
        orientation,
        multiple,
        value,
        defaultValue,
        onChange,
        disabled,
        disallowEmptySelection,
        loop,
      };
      items = itemsProp;
      rootProps = rootPropsProp;
      children = childrenProp;
      asTag = as;
      rest = domRest as Omit<ToggleGroupRootProps<T>, "instance">;
    } else {
      const {
        id,
        orientation = "horizontal",
        multiple,
        value,
        defaultValue,
        onChange,
        disabled,
        disallowEmptySelection,
        loop,
        as = "div" as T,
        items: itemsProp,
        rootProps: rootPropsProp,
        children: childrenProp,
        ...domRest
      } = props;
      options = {
        id,
        orientation,
        multiple,
        value,
        defaultValue,
        onChange,
        disabled,
        disallowEmptySelection,
        loop,
      };
      items = itemsProp;
      rootProps = rootPropsProp;
      children = childrenProp;
      asTag = as;
      rest = domRest as Omit<ToggleGroupRootProps<T>, "instance">;
    }

    const group = createToggleGroup(options);

    const renderedItems = !isUndef(items) ? group.List(items) : null;

    return group.Root(
      { as: asTag, ...rest, ...rootProps } as Omit<ToggleGroupRootProps<T>, "instance">,
      !isUndef(children) && !isNull(renderedItems) ? [renderedItems, children] : (renderedItems ?? children ?? []),
    );
  },
  "ToggleGroup",
);
