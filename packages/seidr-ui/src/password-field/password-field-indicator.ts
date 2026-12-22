import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_INDICATOR } from "../constants.js";
import type { PasswordFieldIndicatorProps } from "./types.js";

/**
 * PasswordFieldIndicator decorative indicator rendered inside the visibility Trigger.
 */
export function PasswordFieldIndicator<T extends keyof SeidrElementTagNameMap = "span">(
  props: PasswordFieldIndicatorProps<T> = {} as PasswordFieldIndicatorProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance: pf,
    visibleContent,
    hiddenContent,
    dataComponent = DATA_COMPONENT_PASSWORD_FIELD,
    dataPart = DATA_PART_INDICATOR,
    ...rest
  } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldIndicator requires an instance coordinator");
  }

  const content: SeidrChild = !isUndef(children)
    ? children
    : Show(
        wrapValue(pf.isVisible),
        () => visibleContent ?? "Hide",
        () => hiddenContent ?? "Show",
      );

  return $(
    as,
    {
      ariaHidden: "true",
      ...pf.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    content,
  );
}
