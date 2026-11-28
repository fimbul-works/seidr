import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  inClient,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEGMENTED_CONTROL, DATA_PART_ITEM } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { UseSegmentedControlItemOptions, UseSegmentedControlItemResult } from "./types.js";

export interface SegmentedControlItemOptions<T extends keyof SeidrElementTagNameMap = "div">
  extends Partial<UseSegmentedControlItemOptions> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit segmented control item instance providing reactive state.
   */
  instance?: UseSegmentedControlItemResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type SegmentedControlItemProps<T extends keyof SeidrElementTagNameMap = "div"> = SegmentedControlItemOptions<T> &
  Omit<SeidrElementProps<T>, keyof SegmentedControlItemOptions<T>>;

/**
 * SegmentedControlItem is the container for a single segment option (role="group").
 */
export function SegmentedControlItem<T extends keyof SeidrElementTagNameMap = "div">(
  props: SegmentedControlItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: item,
    value: _value,
    disabled: _disabled,
    id: customId,
    ref: userRef,
    onclick,
    onpointerdown,
    onkeydown,
    dataComponent = DATA_COMPONENT_SEGMENTED_CONTROL,
    dataPart = DATA_PART_ITEM,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("SegmentedControlItem requires an instance coordinator");
  }

  const itemRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(itemRef, userRef) : itemRef;
  if (isRef(userRef) && getComponentScope()) {
    onUnmounted(() => {
      itemRef(null);
      userRef(null);
    });
  }

  inClient(() => {
    itemRef.bind((el) => {
      if (el) {
        return item.segmentedControl.registerItem(item.value, el, () => Boolean(unwrapValue(item.isDisabled)));
      }
    });
  });

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    onpointerdown,
    (e) => {
      if (item.isFocused()) {
        e.preventDefault();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleClick = composeEventHandlers<PointerEvent>(
    onclick,
    (e) => {
      const target = e.target as HTMLElement;
      if (target.tagName !== "INPUT") {
        item.select();
        inClient(() => {
          item.inputRef()?.focus();
        });
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    onkeydown,
    (e) => {
      // Forward navigation keys if the container element caught the event
      if (e.target !== item.inputRef()) {
        const isNav =
          e.key === "ArrowRight" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowUp" ||
          e.key === "Home" ||
          e.key === "End";
        if (isNav) {
          item.inputRef()?.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: e.key,
              code: e.code,
              bubbles: true,
              cancelable: true,
            }),
          );
        }
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      role: "group",
      id: customId ?? item.id,
      ...item.dataset,
      dataComponent,
      dataPart,
      ...rest,
      ref: mergedRef,
      onpointerdown: handlePointerDown,
      onclick: handleClick,
      onkeydown: handleKeyDown,
    } as SeidrElementProps<T>,
    children,
  );
}
