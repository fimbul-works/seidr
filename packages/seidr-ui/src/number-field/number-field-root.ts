import {
  $,
  composeRefs,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NUMBER_FIELD, DATA_PART_ROOT } from "../constants.js";
import type { NumberFieldRootProps } from "./types.js";

/**
 * NumberFieldRoot is the outer container for a number field (role="group").
 */
export function NumberFieldRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: NumberFieldRootProps<T> = {} as NumberFieldRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: nf,
    id,
    ref: userRef,
    dataComponent = DATA_COMPONENT_NUMBER_FIELD,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!nf) {
    throw new SeidrError("NumberFieldRoot requires an instance coordinator");
  }

  let effectiveRef: Ref<HTMLElement> = nf.rootRef;
  if (isRef<HTMLElement>(userRef)) {
    effectiveRef = composeRefs<HTMLElement>(nf.rootRef, userRef);
    onUnmounted(() => {
      nf.rootRef(null);
      userRef(null);
    });
  }

  return $(
    as,
    {
      role: "group",
      id: id ?? nf.formControl.id,
      ref: effectiveRef as unknown as Ref<SeidrElementTagNameMap[T]>,
      ...nf.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
