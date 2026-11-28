import {
  $,
  composeRefs,
  getComponentScope,
  inClient,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_RADIO_GROUP, DATA_PART_ITEM_CONTROL } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { deriveId } from "../utils/reactive.js";
import type { UseRadioGroupItemResult } from "./types.js";

export interface RadioGroupItemControlOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit radio group item instance providing reactive state.
   */
  instance?: UseRadioGroupItemResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type RadioGroupItemControlProps<T extends keyof SeidrElementTagNameMap = "div"> =
  RadioGroupItemControlOptions<T> & Omit<SeidrElementProps<T>, keyof RadioGroupItemControlOptions<T>>;

/**
 * The visual container representing a radio button (clickable indicator box/circle).
 */
export function RadioGroupItemControl<T extends keyof SeidrElementTagNameMap = "div">(
  props: RadioGroupItemControlProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: item,
    id,
    ref: userRef,
    onclick,
    onkeydown,
    dataComponent = DATA_COMPONENT_RADIO_GROUP,
    dataPart = DATA_PART_ITEM_CONTROL,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("RadioGroupItemControl requires an instance coordinator");
  }

  const controlRef = isRef(userRef) ? composeRefs(item.controlRef, userRef) : item.controlRef;
  if (isRef(userRef) && getComponentScope()) {
    onUnmounted(() => {
      item.controlRef(null);
      userRef(null);
    });
  }

  const handleClick = composeEventHandlers<PointerEvent>(
    onclick,
    () => {
      item.select();
      inClient(() => {
        item.inputRef()?.focus({ preventScroll: true });
      });
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    onkeydown,
    (e) => {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        item.select();
        inClient(() => {
          item.inputRef()?.focus({ preventScroll: true });
        });
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      id: id ?? deriveId(item.id, "control"),
      ...item.dataset,
      dataComponent,
      dataPart,
      ...rest,
      ref: controlRef,
      onclick: handleClick,
      onkeydown: handleKeyDown,
    } as SeidrElementProps<T>,
    children,
  );
}
