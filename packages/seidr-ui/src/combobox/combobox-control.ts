import {
  $,
  composeRefs,
  getComponentScope,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_CONTROL } from "../constants.js";
import type { ComboboxControlProps } from "./types.js";

/**
 * Control container grouping the input and trigger button.
 */
export function ComboboxControl<T extends keyof SeidrElementTagNameMap = "div">(
  props: ComboboxControlProps<T> = {} as ComboboxControlProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    id: customId,
    ref: userRef,
    ...rest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxControl requires an instance coordinator");
  }

  const controlRef = combobox.controlRef as unknown as Ref<SeidrElementTagNameMap[T]>;
  const mergedRef = isRef(userRef) ? composeRefs<SeidrElementTagNameMap[T]>(controlRef, userRef) : controlRef;

  if (isRef(userRef) && getComponentScope()) {
    onUnmounted(() => {
      combobox.controlRef(null);
      userRef(null);
    });
  }

  return $(
    as,
    {
      ref: mergedRef,
      id: customId ?? combobox.controlId,
      dataComponent,
      dataPart: DATA_PART_CONTROL,
      ...combobox.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
