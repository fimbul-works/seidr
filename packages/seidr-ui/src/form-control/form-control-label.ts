import {
  $,
  onUnmounted,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FORM_CONTROL, DATA_PART_LABEL } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { UseFormControlResult } from "./types.js";
import { isNull, isUndef } from "@fimbul-works/hvat";

export interface FormControlLabelOptions<T extends keyof SeidrElementTagNameMap = "label"> {
  /**
   * The HTML element tag name to render.
   * @default "label"
   */
  as?: T;

  /**
   * Explicit instance providing reactive state.
   */
  instance?: UseFormControlResult;

  /**
   * The id of the form control that this label is associated with.
   * Pass `null` to omit the `for` attribute (e.g., when labeling a `role="group"` via `aria-labelledby`).
   */
  htmlFor?: ReactiveValue<string> | null;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type FormControlLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = FormControlLabelOptions<T> &
  Omit<SeidrElementProps<T>, "htmlFor" | "instance" | "dataComponent" | "dataPart">;

/**
 * The label that gives the user information on the form control.
 */
export function FormControlLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: FormControlLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "label" as T,
    instance: form,
    id: customId,
    htmlFor,
    dataComponent = DATA_COMPONENT_FORM_CONTROL,
    dataPart = DATA_PART_LABEL,
    ...rest
  } = props;

  if (!form) {
    throw new SeidrError("FormControlLabel requires an instance coordinator");
  }

  const id = customId ?? deriveId(form.id, "label");
  onUnmounted(form.registerLabel(id));

  const effectiveHtmlFor = as === "label" && !isNull(htmlFor) ? (htmlFor ?? form.fieldId) : undefined;

  return $(
    as,
    {
      id,
      ...(!isUndef(effectiveHtmlFor) ? { htmlFor: effectiveHtmlFor } : {}),
      dataComponent,
      dataPart,
      ...form.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
