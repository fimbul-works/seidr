import {
  $,
  composeRefs,
  isRef,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SWITCH, DATA_PART_THUMB } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { UseSwitchResult } from "./types.js";

export interface SwitchThumbOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit switch instance providing reactive state.
   */
  instance?: UseSwitchResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type SwitchThumbProps<T extends keyof SeidrElementTagNameMap = "div"> = SwitchThumbOptions<T> &
  SeidrElementProps<T>;

/**
 * The thumb that is used to visually indicate whether the switch is on or off.
 * Remains mounted permanently and slides across the control track based on data-checked.
 */
export function SwitchThumb<T extends keyof SeidrElementTagNameMap = "div">(
  props: SwitchThumbProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: sw,
    id,
    ref: userRef,
    dataComponent = DATA_COMPONENT_SWITCH,
    dataPart = DATA_PART_THUMB,
    ...rest
  } = props;

  if (!sw) {
    throw new SeidrError("SwitchThumb requires an instance coordinator");
  }

  const thumbRef = isRef(userRef) ? composeRefs(sw.thumbRef, userRef) : sw.thumbRef;

  return $(
    as,
    {
      id: id ?? deriveId(sw.id, "thumb"),
      ...sw.dataset,
      dataComponent,
      dataPart,
      ...rest,
      ref: thumbRef,
    } as SeidrElementProps<T>,
    children,
  );
}
