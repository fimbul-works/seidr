import {
  $,
  type CleanupFunction,
  type DerivedValue,
  isValue,
  onUnmounted,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FORM_CONTROL, DATA_PART_ERROR_MESSAGE } from "../constants.js";
import { deriveId, mapReactive, orReactive } from "../utils/reactive.js";
import type { UseFormControlResult } from "./types.js";

export interface FormControlErrorMessageOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit instance providing reactive state.
   */
  instance?: UseFormControlResult;

  /**
   * Used to force mounting when more control is needed.
   * Useful when controlling animation.
   */
  forceMount?: ReactiveValue<boolean>;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type FormControlErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> =
  FormControlErrorMessageOptions<T> & SeidrElementProps<T>;

/**
 * The error message that gives the user information about how to fix a validation error on the form control.
 */
export function FormControlErrorMessage<T extends keyof SeidrElementTagNameMap = "div">(
  props: FormControlErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: form,
    id: customId,
    forceMount,
    dataComponent = DATA_COMPONENT_FORM_CONTROL,
    dataPart = DATA_PART_ERROR_MESSAGE,
    ...rest
  } = props;

  if (!form) {
    throw new SeidrError("FormControlErrorMessage requires an instance coordinator");
  }

  const errorMessageId = customId ?? deriveId(form.id, "error-message");
  const shouldMount = wrapValue(orReactive(forceMount, form.isInvalid));

  return Show(shouldMount, () => {
    let unregister: CleanupFunction | undefined;
    let unbind: CleanupFunction | undefined;

    if (isValue(form.isInvalid)) {
      unbind = form.isInvalid.bind((inv) => {
        unregister?.();
        unregister = inv ? form.registerErrorMessage(errorMessageId) : undefined;
      });
    } else if (form.isInvalid) {
      unregister = form.registerErrorMessage(errorMessageId);
    }

    onUnmounted(() => {
      unbind?.();
      unregister?.();
    });

    return $(
      as,
      {
        hidden: mapReactive(form.isInvalid, (inv) => !inv),
        id: errorMessageId,
        dataComponent,
        dataPart,
        ...form.dataset,
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );
  }) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
