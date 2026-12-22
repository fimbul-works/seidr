import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type CleanupFunction,
  isValue,
  mergeStyleProps,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD, DATA_PART_VALUE_DESCRIPTION } from "../constants.js";
import { deriveId, mapReactive } from "../utils/reactive.js";
import type { TimeFieldValueDescriptionProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Screen-reader value description element announcing the full selected time.
 */
export function TimeFieldValueDescription<T extends keyof SeidrElementTagNameMap = "div">(
  props: TimeFieldValueDescriptionProps<T> = {} as TimeFieldValueDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    id: customId,
    children: propsChildren,
    style: userStyle,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldValueDescription requires an instance coordinator");
  }

  const id = customId ?? deriveId(instance.formControl.id, "value-description");
  const resolvedChildren = resolveChildren(children, propsChildren);

  if (!isUndef(resolvedChildren)) {
    onUnmounted(instance.registerValueDescription(id));
  } else {
    let unregister: CleanupFunction | undefined;
    let unbind: CleanupFunction | undefined;
    if (isValue(instance.formattedValue)) {
      unbind = instance.formattedValue.bind((fv) => {
        unregister?.();
        unregister = fv ? instance.registerValueDescription(id) : undefined;
      });
    } else if (instance.formattedValue) {
      unregister = instance.registerValueDescription(id);
    }

    onUnmounted(() => {
      unbind?.();
      unregister?.();
    });
  }

  const defaultContent = mapReactive(instance.formattedValue, (fv) =>
    fv ? instance.translations.selectedTimeDescription(fv) : "",
  );

  return $(
    as,
    {
      id,
      style: mergeStyleProps({ display: "none" }, userStyle),
      dataComponent,
      dataPart: DATA_PART_VALUE_DESCRIPTION,
      ...rest,
    } as SeidrElementProps<T>,
    isUndef(resolvedChildren) ? defaultContent : resolvedChildren,
  );
}
