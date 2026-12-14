import {
  $,
  composeRefs,
  isRef,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_CONTROL } from "../constants.js";
import type { PasswordFieldControlProps } from "./types.js";

/**
 * PasswordFieldControl container grouping the Input and visibility Trigger.
 */
export function PasswordFieldControl<T extends keyof SeidrElementTagNameMap = "div">(
  props: PasswordFieldControlProps<T> = {} as PasswordFieldControlProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: pf,
    ref: userRef,
    dataComponent = DATA_COMPONENT_PASSWORD_FIELD,
    dataPart = DATA_PART_CONTROL,
    ...rest
  } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldControl requires an instance coordinator");
  }

  const effectiveRef = isRef(userRef) ? composeRefs(pf.controlRef, userRef) : pf.controlRef;

  return $(
    as,
    {
      ref: effectiveRef,
      ...pf.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
