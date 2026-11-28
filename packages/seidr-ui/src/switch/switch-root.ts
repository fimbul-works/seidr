import {
  $,
  composeRefs,
  isRef,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SWITCH, DATA_PART_ROOT } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { UseSwitchOptions, UseSwitchResult } from "./types.js";

export interface SwitchRootOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseSwitchOptions {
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

export type SwitchRootProps<T extends keyof SeidrElementTagNameMap = "div"> = SwitchRootOptions<T> &
  SeidrElementProps<T>;

/**
 * SwitchRoot is the outer container for a switch widget (role="group").
 */
export function SwitchRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: SwitchRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: sw,
    id,
    name,
    fieldId,
    checked,
    defaultChecked,
    onChange,
    value,
    validationState,
    required,
    disabled,
    readOnly,
    ref: userRef,
    onpointerdown,
    dataComponent = DATA_COMPONENT_SWITCH,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!sw) {
    throw new SeidrError("SwitchRoot requires an instance coordinator");
  }

  const rootRef = isRef(userRef) ? composeRefs(sw.rootRef, userRef) : sw.rootRef;

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    onpointerdown,
    (e) => {
      // For consistency with native controls, prevent blur on pointerdown when already focused
      if (sw.isFocused()) {
        e.preventDefault();
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      role: "group",
      id: id ?? sw.id,
      ...sw.dataset,
      dataComponent,
      dataPart,
      ...rest,
      ref: rootRef,
      onpointerdown: handlePointerDown,
    } as SeidrElementProps<T>,
    children,
  );
}
