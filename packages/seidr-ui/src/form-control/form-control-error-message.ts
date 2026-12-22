import {
  $,
  type DerivedValue,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FORM_CONTROL, DATA_PART_ERROR_MESSAGE } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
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
    dataComponent = DATA_COMPONENT_FORM_CONTROL,
    dataPart = DATA_PART_ERROR_MESSAGE,
    ...rest
  } = props;

  if (!form) {
    throw new SeidrError("FormControlErrorMessage requires an instance coordinator");
  }

  const errorMessageId = customId ?? deriveId(form.id, "error-message");
  const shouldMount = wrapValue(form.isInvalid);

  return Show(shouldMount, () => {
    const unregister = form.registerErrorMessage(errorMessageId);

    onUnmounted(() => {
      unregister();
    });

    return $(
      as,
      {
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
