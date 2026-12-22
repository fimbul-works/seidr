import {
  $,
  composeRefs,
  createRef,
  type DerivedValue,
  isRef,
  mergeStyleProps,
  onBeforeUnmount,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  waitForAnimations,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_CONTENT } from "../constants.js";
import { PopperPositioner } from "../popper/popper-positioner.js";
import type { ComboboxContentProps } from "./types.js";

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
    ref: userRef,
    style: userStyle,
    ...rest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxContent requires an instance coordinator");
  }

  const renderContent = (): SeidrElementTagNameMap[T] => {
    const internalRef = createRef<SeidrElementTagNameMap[T]>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    internalRef.bind((el) => {
      combobox.contentRef(el);
    });

    onBeforeUnmount((signal) => {
      const el = internalRef();
      if (!el) return;
      el.setAttribute("data-exiting", "");
      return waitForAnimations(el, { signal });
    });

    onUnmounted(() => {
      combobox.contentRef(null);
    });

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

  return Show(wrapValue(combobox.isOpen), renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
