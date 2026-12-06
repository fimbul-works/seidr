import { DEFAULT_VALIDATE_ON } from "../constants.js";
import type { FormContext } from "../context/types.js";
import type { FieldHandle, FieldOptions, FieldPath, FieldPathValue } from "../types.js";
import { normalizePath } from "../utils/path.js";
import { normalizeTriggers } from "../validation/normalize-triggers.js";
import { validateField } from "../validation/validate-field.js";
import { buildFieldHandle } from "./build-field-handle.js";
import { getOrCreateRecord } from "./get-or-create-record.js";

/**
 * Registers or retrieves a cached `FieldHandle` for `path`, merging any supplied `fieldOptions`
 * and running `"mount"` validation when configured for the field or form.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @template {FieldPath<TInput> & string} P - Typed dot-separated field path
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {P} path - Field path
 * @param {FieldOptions<FieldPathValue<TInput, P>, TInput>} [fieldOptions] - Optional per-field configuration
 * @returns {FieldHandle<FieldPathValue<TInput, P>, TInput>} Reactive field handle
 */
export const getField = <TInput extends Record<string, unknown>, TOutput, P extends FieldPath<TInput> & string>(
  ctx: FormContext<TInput, TOutput>,
  path: P,
  fieldOptions?: FieldOptions<FieldPathValue<TInput, P>, TInput>,
): FieldHandle<FieldPathValue<TInput, P>, TInput> => {
  const normalized = normalizePath(path) as P;
  const record = getOrCreateRecord(ctx, normalized, fieldOptions as FieldOptions<unknown, TInput> | undefined);
  const isFirstMount = !record.handle;
  if (!record.handle) {
    record.handle = buildFieldHandle<FieldPathValue<TInput, P>, TInput, TOutput>(
      ctx,
      normalized,
      () => normalized,
      () => record,
    ) as FieldHandle<unknown, TInput>;
  }

  const mountTriggers = normalizeTriggers(record.options.validateOn ?? ctx.options.validateOn, DEFAULT_VALIDATE_ON);
  if ((isFirstMount || fieldOptions) && mountTriggers.has("mount")) {
    void validateField(ctx, normalized, "mount");
  }

  return record.handle as FieldHandle<FieldPathValue<TInput, P>, TInput>;
};
