import {
  $,
  composeRefs,
  isRef,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_CHECKBOX, DATA_PART_ROOT } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { UseCheckboxOptions, UseCheckboxResult } from "./types.js";

export interface CheckboxRootOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseCheckboxOptions {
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

export type CheckboxRootProps<T extends keyof SeidrElementTagNameMap = "div"> = CheckboxRootOptions<T> &
  SeidrElementProps<T>;

/**
 * CheckboxRoot is the outer container for a checkbox widget (role="group").
 */
export function CheckboxRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: CheckboxRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: cb,
    id,
    name,
    fieldId,
    checked,
    defaultChecked,
    onChange,
    indeterminate,
    value,
    validationState,
    required,
    disabled,
    readOnly,
    ref: userRef,
    onpointerdown,
    dataComponent = DATA_COMPONENT_CHECKBOX,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!cb) {
    throw new SeidrError("CheckboxRoot requires an instance coordinator");
  }

  const rootRef = isRef(userRef) ? composeRefs(cb.rootRef, userRef) : cb.rootRef;

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    onpointerdown,
    (e) => {
      // For consistency with native controls, prevent blur on pointerdown when already focused
      if (cb.isFocused()) {
        e.preventDefault();
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      role: "group",
      id: id ?? cb.id,
      ...cb.dataset,
      dataComponent,
      dataPart,
      ...rest,
      ref: rootRef,
      onpointerdown: handlePointerDown,
    } as SeidrElementProps<T>,
    children,
  );
}
