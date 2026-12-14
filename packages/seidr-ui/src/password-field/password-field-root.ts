import {
  $,
  composeRefs,
  isRef,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_ROOT } from "../constants.js";
import type { PasswordFieldRootProps } from "./types.js";

/**
 * PasswordFieldRoot container element (role="group").
 */
export function PasswordFieldRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: PasswordFieldRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: pf,
    id,
    ref: userRef,
    dataComponent = DATA_COMPONENT_PASSWORD_FIELD,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldRoot requires an instance coordinator");
  }

  const effectiveRef = isRef(userRef) ? composeRefs(pf.rootRef, userRef) : pf.rootRef;

  return $(
    as,
    {
      role: "group",
      id: id ?? pf.id,
      ref: effectiveRef,
      ...pf.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
