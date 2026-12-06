import { isUndef } from "@fimbul-works/hvat";
import { createRef } from "@fimbul-works/seidr";
import type { FormContext } from "../context/types.js";
import type { FieldOptions } from "../types.js";
import { cloneValue, getByPath, normalizePath, setByPath } from "../utils/path.js";
import type { FieldInternalRecord } from "./types.js";

/**
 * Retrieves an existing internal field record for `rawPath` or initializes a new one,
 * merging updated `fieldOpts` and applying `defaultValue` when the current value is `undefined`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} rawPath - Raw field path
 * @param {FieldOptions<unknown, TInput>} [fieldOpts] - Optional per-field configuration
 * @returns {FieldInternalRecord<unknown, TInput>} Existing or newly created field record
 */
export const getOrCreateRecord = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: string,
  fieldOpts?: FieldOptions<unknown, TInput>,
): FieldInternalRecord<unknown, TInput> => {
  const path = normalizePath(rawPath);
  let record = ctx.fieldRecords.get(path);
  if (!record) {
    record = {
      path,
      options: fieldOpts ? { ...fieldOpts } : {},
      showValidOverride: ctx.createInternalValue<boolean | undefined>(fieldOpts?.showValidState),
      ref: createRef<HTMLElement>(),
      elements: new Set(),
      seq: 0,
      abortController: null,
      debouncedRun: null,
      debouncedWarnRun: null,
      debouncedMs: 0,
      handle: null,
    };
    ctx.fieldRecords.set(path, record);
  } else if (fieldOpts) {
    record.options = { ...record.options, ...fieldOpts };
    if ("showValidState" in fieldOpts) {
      record.showValidOverride(fieldOpts.showValidState);
    }
  }

  if (fieldOpts && "defaultValue" in fieldOpts && !isUndef(fieldOpts.defaultValue)) {
    const curVal = getByPath(ctx.valuesState(), path);
    if (isUndef(curVal)) {
      ctx.valuesState(setByPath(ctx.valuesState(), path, cloneValue(fieldOpts.defaultValue)));
      if (isUndef(getByPath(ctx.initialValuesState(), path))) {
        ctx.initialValuesState(setByPath(ctx.initialValuesState(), path, cloneValue(fieldOpts.defaultValue)));
      }
    }
  }

  return record;
};
