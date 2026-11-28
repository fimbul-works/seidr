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
import { DATA_COMPONENT_CHECKBOX, DATA_PART_CONTROL } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { deriveId } from "../utils/reactive.js";
import type { UseCheckboxResult } from "./types.js";

export interface CheckboxControlOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit checkbox instance providing reactive state.
   */
  instance?: UseCheckboxResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type CheckboxControlProps<T extends keyof SeidrElementTagNameMap = "div"> = CheckboxControlOptions<T> &
  SeidrElementProps<T>;

/**
 * The element that visually represents a checkbox.
 * Interacting via click or Space key toggles state and focuses the hidden input.
 */
export function CheckboxControl<T extends keyof SeidrElementTagNameMap = "div">(
  props: CheckboxControlProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: cb,
    id,
    ref: userRef,
    onclick,
    onkeydown,
    dataComponent = DATA_COMPONENT_CHECKBOX,
    dataPart = DATA_PART_CONTROL,
    ...rest
  } = props;

  if (!cb) {
    throw new SeidrError("CheckboxControl requires an instance coordinator");
  }

  const controlRef = isRef(userRef) ? composeRefs(cb.controlRef, userRef) : cb.controlRef;

  const handleClick = composeEventHandlers<PointerEvent>(
    onclick,
    () => {
      cb.toggle();
      inClient(() => {
        cb.inputRef()?.focus({ preventScroll: true });
      });
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    onkeydown,
    (e) => {
      if (e.key === " ") {
        e.preventDefault();
        cb.toggle();
        inClient(() => {
          cb.inputRef()?.focus({ preventScroll: true });
        });
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      id: id ?? deriveId(cb.id, "control"),
      ...cb.dataset,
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
