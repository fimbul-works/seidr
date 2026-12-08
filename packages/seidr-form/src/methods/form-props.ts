import { createRef } from "@fimbul-works/seidr";
import { INTERNAL } from "../constants.js";
import { handleSubmit } from "../handle-submit.js";
import type { FormElementProps, FormInstance } from "../types.js";

/**
 * Returns spreadable `<form>` attributes (`noValidate`, `onsubmit`, `ref`) linking `submit(form)`.
 *
 * @template {Record<string, unknown>} TInput
 * @template [TOutput=TInput]
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {(values: TOutput, event?: Event) => void | Promise<void>} onValid - Valid submission handler
 * @param {(form: FormInstance<TInput, TOutput>, event?: Event) => void} [onInvalid] - Invalid submission handler
 * @returns {FormElementProps} Native `<form>` element props
 */
export const formProps = <TInput extends Record<string, unknown>, TOutput = TInput>(
  form: FormInstance<TInput, TOutput>,
  onValid: (values: TOutput, event?: Event) => void | Promise<void>,
  onInvalid?: (form: FormInstance<TInput, TOutput>, event?: Event) => void,
): FormElementProps => {
  const store = form[INTERNAL];
  const ref = createRef<HTMLFormElement>();
  ref.watch((el) => {
    store.element = el;
  });

  return {
    noValidate: true,
    onsubmit: handleSubmit(form, onValid, onInvalid),
    ref,
  };
};
