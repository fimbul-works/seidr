import {
  $,
  composeRefs,
  inClient,
  isRef,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SWITCH, DATA_PART_CONTROL } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { deriveId } from "../utils/reactive.js";
import type { UseSwitchResult } from "./types.js";

export interface SwitchControlOptions<T extends keyof SeidrElementTagNameMap = "div"> {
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

export type SwitchControlProps<T extends keyof SeidrElementTagNameMap = "div"> = SwitchControlOptions<T> &
  SeidrElementProps<T>;

/**
 * The element that visually represents the switch track/control.
 * Interacting via click or Space key toggles state and focuses the hidden input.
 */
export function SwitchControl<T extends keyof SeidrElementTagNameMap = "div">(
  props: SwitchControlProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: sw,
    id,
    ref: userRef,
    onclick,
    onkeydown,
    dataComponent = DATA_COMPONENT_SWITCH,
    dataPart = DATA_PART_CONTROL,
    ...rest
  } = props;

  if (!sw) {
    throw new SeidrError("SwitchControl requires an instance coordinator");
  }

  const controlRef = isRef(userRef) ? composeRefs(sw.controlRef, userRef) : sw.controlRef;

  const handleClick = composeEventHandlers<PointerEvent>(
    onclick,
    () => {
      sw.toggle();
      inClient(() => {
        sw.inputRef()?.focus({ preventScroll: true });
      });
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    onkeydown,
    (e) => {
      if (e.key === " ") {
        e.preventDefault();
        sw.toggle();
        inClient(() => {
          sw.inputRef()?.focus({ preventScroll: true });
        });
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      id: id ?? deriveId(sw.id, "control"),
      ...sw.dataset,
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
