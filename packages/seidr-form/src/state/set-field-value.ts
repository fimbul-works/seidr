import { isFn } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import type { ValidationTrigger } from "../types.js";
import { getByPath, normalizePath, setByPath } from "../utils/path.js";
import { scheduleTriggerValidation } from "../validation/schedule-trigger-validation.js";

/**
 * Updates a single field's value (supporting functional updaters) at `rawPath` and, when a
 * validation `trigger` is supplied, schedules validation according to the field/form triggers.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} rawPath - Target field path
 * @param {unknown} nextValue - New value or `(prev) => next` updater function
 * @param {ValidationTrigger | null} trigger - Trigger event to evaluate, or `null` to skip validation
 */
export const setFieldValue = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: string,
  nextValue: unknown,
  trigger: ValidationTrigger | null,
): void => {
  const path = normalizePath(rawPath);
  const prevAll = ctx.valuesState();
  const current = getByPath(prevAll, path);
  const resolved = isFn(nextValue) ? nextValue(current) : nextValue;
  if (!Object.is(current, resolved)) {
    ctx.valuesState(setByPath(prevAll, path, resolved));
  }
  if (trigger) {
    scheduleTriggerValidation(ctx, path, trigger);
  }
};
