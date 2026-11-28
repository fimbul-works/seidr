import {
  $,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FORM_CONTROL, DATA_PART_DESCRIPTION } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { UseFormControlResult } from "./types.js";

export interface FormControlDescriptionOptions<T extends keyof SeidrElementTagNameMap = "div"> {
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

export type FormControlDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> =
  FormControlDescriptionOptions<T> & SeidrElementProps<T>;

/**
 * The description that gives the user more information on the form control.
 */
export function FormControlDescription<T extends keyof SeidrElementTagNameMap = "div">(
  props: FormControlDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: form,
    id: customId,
    dataComponent = DATA_COMPONENT_FORM_CONTROL,
    dataPart = DATA_PART_DESCRIPTION,
    ...rest
  } = props;

  if (!form) {
    throw new SeidrError("FormControlDescription requires an instance coordinator");
  }

  const descriptionId = customId ?? deriveId(form.id, "description");
  onUnmounted(form.registerDescription(descriptionId));

  return $(
    as,
    {
      id: descriptionId,
      dataComponent,
      dataPart,
      ...form.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
