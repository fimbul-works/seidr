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
import { DATA_COMPONENT_SELECT, DATA_PART_CONTENT } from "../constants.js";
import { PopperPositioner } from "../popper/popper-positioner.js";
import type { SelectContentProps } from "./types.js";

/**
 * Floating content container element for a Select dropdown.
 * Under Option A portal ownership, `SelectContent` never portals itself directly;
 * wrap it in `instance.Portal(...)` when portaling is desired.
 */
export function SelectContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: SelectContentProps<T> = {} as SelectContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: select,
    dataComponent = DATA_COMPONENT_SELECT,
    ref: userRef,
    style: userStyle,
    ...rest
  } = props;

  if (!select) {
    throw new SeidrError("SelectContent requires an instance coordinator");
  }

  const renderContent = (): SeidrChild => {
    const internalRef = createRef<SeidrElementTagNameMap[T]>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    internalRef.bind((el) => {
      select.contentRef(el);
    });

    onBeforeUnmount((signal) => {
      const el = internalRef();
      if (!el) return;
      el.setAttribute("data-exiting", "");
      return waitForAnimations(el, { signal });
    });

    onUnmounted(() => {
      select.contentRef(null);
    });

    const contentEl = $(
      as,
      {
        ref: mergedRef,
        dataComponent,
        dataPart: DATA_PART_CONTENT,
        ...select.disclosureDataSet,
        style: mergeStyleProps({ position: "relative" }, userStyle),
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );

    return PopperPositioner<"div">(
      {
        instance: select.popper,
        dataComponent,
      },
      contentEl,
    );
  };

  return Show(wrapValue(select.isOpen), renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
