import { INTERNAL } from "./constants.js";
import type { FormInstance } from "./types.js";
import { validate } from "./validate/index.js";

/**
 * Creates a form submission handler that validates the schema, invokes `onValid` with the
 * parsed/coerced output (or `onInvalid` on failure), and tracks `isSubmitted` and `isSubmitting`.
 *
 * @template {Record<string, unknown>} TInput
 * @template [TOutput=TInput]
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {(values: TOutput, event?: Event) => void | Promise<void>} onValid - Handler invoked when validation succeeds
 * @param {(form: FormInstance<TInput, TOutput>, event?: Event) => void} [onInvalid] - Optional handler invoked when validation fails
 * @returns {(event?: Event) => Promise<void>} Event handler / submit runner
 */
export const handleSubmit = <TInput extends Record<string, unknown>, TOutput = TInput>(
  form: FormInstance<TInput, TOutput>,
  onValid: (values: TOutput, event?: Event) => void | Promise<void>,
  onInvalid?: (form: FormInstance<TInput, TOutput>, event?: Event) => void,
): ((event?: Event) => Promise<void>) => {
  const store = form[INTERNAL];

  return async (event?: Event): Promise<void> => {
    event?.preventDefault?.();
    const submissionId = ++store.submissionId;

    const cur = store.state();
    store.state({ ...cur, isSubmitted: true, isSubmitting: true });

    try {
      const result = await validate(form, { shouldFocus: store.focusOnError });
      if (store.submissionId !== submissionId) {
        return;
      }
      if (!result.issues) {
        await onValid(result.value, event);
      } else {
        onInvalid?.(form, event);
      }
    } finally {
      if (store.submissionId === submissionId) {
        const latest = store.state();
        if (latest.isSubmitting) {
          store.state({ ...latest, isSubmitting: false });
        }
      }
    }
  };
};
