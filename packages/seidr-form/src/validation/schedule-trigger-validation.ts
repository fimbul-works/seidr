import { DEFAULT_REVALIDATE_ON, DEFAULT_VALIDATE_ON } from "../constants.js";
import type { FormContext } from "../context/types.js";
import { cancelPendingDebounced } from "../field/cancel-pending-debounced.js";
import { getDebounceMs } from "../field/get-debounce-ms.js";
import { syncErrorsState } from "../state/sync-errors-state.js";
import type { ValidationTrigger } from "../types.js";
import { debounce } from "../utils/debounce.js";
import { normalizePath } from "../utils/path.js";
import { evaluateFieldWarningsOnly } from "./evaluate-field-warnings-only.js";
import { normalizeTriggers } from "./normalize-triggers.js";
import { validateField } from "./validate-field.js";

/**
 * Evaluates whether `trigger` should run validation or warning-only checks for `rawPath`
 * (applying `validateOn` / `revalidateOn` rules and optional per-field/form debouncing),
 * and clears manual errors on `"input"` or `"change"` events.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} rawPath - Target field path
 * @param {ValidationTrigger} trigger - Lifecycle event that occurred on the field
 */
export const scheduleTriggerValidation = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: string,
  trigger: ValidationTrigger,
): void => {
  const path = normalizePath(rawPath);
  const record = ctx.fieldRecords.get(path);

  if (trigger === "input" || trigger === "change") {
    if (ctx.manualErrors.delete(path)) {
      syncErrorsState(ctx);
    }
  }

  const hasErr = (ctx.errorsMapState()[path]?.length ?? 0) > 0;
  const isRevalidating = Boolean(ctx.validatedMapState()[path] || hasErr || ctx.submitCountState() > 0);
  const activeTriggers = normalizeTriggers(
    isRevalidating
      ? (record?.options.revalidateOn ?? ctx.options.revalidateOn)
      : (record?.options.validateOn ?? ctx.options.validateOn),
    isRevalidating ? DEFAULT_REVALIDATE_ON : DEFAULT_VALIDATE_ON,
  );

  const waitMs = getDebounceMs(ctx, record);

  if (!activeTriggers.has(trigger)) {
    if ((trigger === "input" || trigger === "change") && (record?.options.warn || ctx.options.warn)) {
      if (waitMs > 0 && record) {
        if (!record.debouncedWarnRun || record.debouncedMs !== waitMs) {
          record.debouncedWarnRun?.cancel();
          record.debouncedWarnRun = debounce(() => evaluateFieldWarningsOnly(ctx, path), waitMs);
          record.debouncedMs = waitMs;
        }
        record.debouncedWarnRun();
      } else {
        evaluateFieldWarningsOnly(ctx, path);
      }
    }
    return;
  }

  if (trigger === "blur" || waitMs <= 0 || !record) {
    cancelPendingDebounced(record);
    void validateField(ctx, path, trigger);
    return;
  }

  if (!record.debouncedRun || record.debouncedMs !== waitMs) {
    record.debouncedRun?.cancel();
    record.debouncedRun = debounce((t) => {
      void validateField(ctx, path, t);
    }, waitMs);
    record.debouncedMs = waitMs;
  }
  record.debouncedRun(trigger);
};
