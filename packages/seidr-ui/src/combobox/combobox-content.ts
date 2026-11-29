import {
  $,
  composeRefs,
  type DerivedValue,
  getComponentScope,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_CONTENT } from "../constants.js";
import { PopperPositioner } from "../popper/popper-positioner.js";
import { orReactive } from "../utils/reactive.js";
import type { ComboboxContentProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Dropdown overlay container for Combobox listbox content.
 * Follows Option A portal ownership: never portals itself (portaling is owned solely by `instance.Portal`).
 */
export function ComboboxContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: ComboboxContentProps<T> = {} as ComboboxContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    forceMount,
    ref: userRef,
    style: userStyle,
    ...rest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxContent requires an instance coordinator");
  }

  const renderContent = (): SeidrElementTagNameMap[T] => {
    const contentRef = combobox.contentRef as unknown as Ref<SeidrElementTagNameMap[T]>;
    const mergedRef = isRef(userRef) ? composeRefs<SeidrElementTagNameMap[T]>(contentRef, userRef) : contentRef;

    if (isRef(userRef) && getComponentScope()) {
      onUnmounted(() => {
        combobox.contentRef(null);
        userRef(null);
      });
    }

    const contentEl = $(
      as,
      {
        ref: mergedRef,
        dataComponent,
        dataPart: DATA_PART_CONTENT,
        dataExpanded: combobox.disclosureDataSet.dataExpanded,
        dataClosed: combobox.disclosureDataSet.dataClosed,
        style: mergeStyleProps({ outline: "none" }, userStyle),
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );

    return PopperPositioner<"div">(
      {
        instance: combobox.popper,
        dataComponent,
      },
      contentEl,
    ) as unknown as SeidrElementTagNameMap[T];
  };

  const shouldMountCondition =
    isUndef(forceMount) && combobox.forceMount === false
      ? combobox.isOpen
      : orReactive(forceMount, combobox.forceMount, combobox.isOpen);

  return Show(wrapValue(shouldMountCondition), renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
