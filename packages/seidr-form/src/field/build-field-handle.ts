import { isNullish, isUndef } from "@fimbul-works/hvat";
import { isValue, mergeValues, type ReactiveValue, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import type { FormContext } from "../context/types.js";
import { clearErrors } from "../state/clear-errors.js";
import { clearWarnings } from "../state/clear-warnings.js";
import { setError } from "../state/set-error.js";
import { setFieldValue } from "../state/set-field-value.js";
import { setTouched } from "../state/set-touched.js";
import { setWarning } from "../state/set-warning.js";
import type { FieldHandle, FieldOptions, ValidationState } from "../types.js";
import { cloneValue, deepEqual, getByPath, setByPath } from "../utils/path.js";
import { scheduleTriggerValidation } from "../validation/schedule-trigger-validation.js";
import { validateField } from "../validation/validate-field.js";
import { cancelPendingDebounced } from "./cancel-pending-debounced.js";
import { createFieldControlProps } from "./create-field-control-props.js";
import { createFieldRefWithSync } from "./create-field-ref-with-sync.js";
import { focusFieldByPath } from "./focus-field-by-path.js";
import { registerFieldElement } from "./register-field-element.js";
import type { FieldInternalRecord } from "./types.js";

/**
 * Constructs a reactive `FieldHandle` bound to either a static path or a reactive `ObservableValue<string>`
 * path (used by `FieldArrayHandle.field(index, subPath)` when `index` is reactive).
 *
 * @template TVal - Field value type
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {ReactiveValue<string>} nameProp - Static field path or observable path for dynamic array items
 * @param {() => string} getPath - Accessor returning the current normalized field path
 * @param {() => FieldInternalRecord<unknown, TInput>} getRecord - Accessor returning the field's internal record
 * @param {FieldOptions<TVal, TInput>} [fieldOpts] - Optional per-field configuration
 * @returns {FieldHandle<TVal, TInput>} Reactive field handle with imperatives and DOM prop builders
 */
export const buildFieldHandle = <TVal, TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  nameProp: ReactiveValue<string>,
  getPath: () => string,
  getRecord: () => FieldInternalRecord<unknown, TInput>,
  fieldOpts?: FieldOptions<TVal, TInput>,
): FieldHandle<TVal, TInput> => {
  const isDynamic = isValue(nameProp);
  const initialRecord = getRecord();
  const recordParents = isDynamic ? [nameProp] : [];

  const value = isDynamic
    ? mergeValues(() => getByPath(ctx.valuesState(), getPath()) as TVal, { parents: [ctx.valuesState, nameProp] })
    : ctx.valuesState.as((v) => getByPath(v, getPath()) as TVal);
  const initialValue = isDynamic
    ? mergeValues(() => getByPath(ctx.initialValuesState(), getPath()) as TVal, {
        parents: [ctx.initialValuesState, nameProp],
      })
    : ctx.initialValuesState.as((v) => getByPath(v, getPath()) as TVal);
  const stringValue = value.as((v) => (isNullish(v) ? "" : String(v)));
  const fieldErrs = isDynamic
    ? mergeValues(() => ctx.errorsMapState()[getPath()] ?? [], { parents: [ctx.errorsMapState, nameProp] })
    : ctx.errorsMapState.as((map) => map[getPath()] ?? []);
  const fieldError = fieldErrs.as((list) => list[0]);
  const fieldWarns = isDynamic
    ? mergeValues(() => ctx.warningsMapState()[getPath()] ?? [], { parents: [ctx.warningsMapState, nameProp] })
    : ctx.warningsMapState.as((map) => map[getPath()] ?? []);
  const fieldWarning = fieldWarns.as((list) => list[0]);
  const isFieldValidated = isDynamic
    ? mergeValues(() => Boolean(ctx.validatedMapState()[getPath()]), { parents: [ctx.validatedMapState, nameProp] })
    : ctx.validatedMapState.as((map) => Boolean(map[getPath()]));
  const effectiveShowValid = mergeValues(
    () => fieldOpts?.showValidState ?? getRecord().showValidOverride() ?? ctx.showValidStateState(),
    { parents: [initialRecord.showValidOverride, ctx.showValidStateState, ...recordParents] },
  );

  const validationState = mergeValues<ValidationState | undefined>(
    () => {
      if (fieldErrs().length > 0) {
        return "invalid";
      }
      if (isFieldValidated() && effectiveShowValid()) {
        return "valid";
      }
      return undefined;
    },
    { parents: [fieldErrs, isFieldValidated, effectiveShowValid] },
  );

  const isInvalid = fieldErrs.as((list) => list.length > 0);
  const isValid = fieldErrs.as((list) => list.length === 0);
  const isTouchedField = isDynamic
    ? mergeValues(() => Boolean(ctx.touchedMapState()[getPath()]), { parents: [ctx.touchedMapState, nameProp] })
    : ctx.touchedMapState.as((map) => Boolean(map[getPath()]));
  const isDirtyField = mergeValues(() => !deepEqual(value(), initialValue()), {
    parents: [value, initialValue],
  });
  const isValidatingField = isDynamic
    ? mergeValues(() => Boolean(ctx.validatingMapState()[getPath()]), { parents: [ctx.validatingMapState, nameProp] })
    : ctx.validatingMapState.as((map) => Boolean(map[getPath()]));

  const ariaInvalid = validationState.as((s): "true" | undefined => (s === "invalid" ? "true" : undefined));
  const dataInvalid = validationState.as((s): "" | undefined => (s === "invalid" ? "" : undefined));
  const dataValid = validationState.as((s): "" | undefined => (s === "valid" ? "" : undefined));

  const handleBlur = (): void => {
    const p = getPath();
    setTouched(ctx, p, true);
    scheduleTriggerValidation(ctx, p, "blur");
  };

  const notifyInput = (): void => {
    scheduleTriggerValidation(ctx, getPath(), "input");
  };

  const notifyChange = (): void => {
    scheduleTriggerValidation(ctx, getPath(), "change");
  };

  const controlProps = createFieldControlProps({
    ctx,
    nameProp,
    getPath,
    getRecord,
    value,
    stringValue,
    fieldError,
    validationState,
    ariaInvalid,
    dataInvalid,
    dataValid,
    handleBlur,
  });

  return {
    get name() {
      return getPath();
    },
    value,
    stringValue,
    initialValue,
    error: fieldError,
    errors: fieldErrs,
    warning: fieldWarning,
    warnings: fieldWarns,
    validationState,
    isInvalid,
    isValid,
    showValidState: effectiveShowValid,
    isTouched: isTouchedField,
    isDirty: isDirtyField,
    isValidating: isValidatingField,
    ref: initialRecord.ref,

    setValue: (next) => setFieldValue(ctx, getPath(), next, "change"),
    setError: (msg) => setError(ctx, getPath(), msg),
    setWarning: (msg) => setWarning(ctx, getPath(), msg),
    setTouched: (touched = true) => setTouched(ctx, getPath(), touched),
    clearErrors: () => clearErrors(ctx, getPath()),
    clearWarnings: () => clearWarnings(ctx, getPath()),
    validate: (trigger = "change") => validateField(ctx, getPath(), trigger),
    reset: (nextValue) => {
      const p = getPath();
      const rec = getRecord();
      cancelPendingDebounced(rec);
      rec.abortController?.abort();
      if (!isUndef(nextValue)) {
        ctx.initialValuesState(setByPath(ctx.initialValuesState(), p, cloneValue(nextValue)));
      }
      const initVal = getByPath(ctx.initialValuesState(), p);
      ctx.valuesState(setByPath(ctx.valuesState(), p, cloneValue(initVal)));
      setTouched(ctx, p, false);
      clearErrors(ctx, p);
      clearWarnings(ctx, p);
    },
    focus: () => focusFieldByPath(ctx, getPath()),
    handleBlur,
    registerElement: (el) => registerFieldElement(getRecord(), el),
    createElementRef: <K extends keyof SeidrElementTagNameMap = keyof SeidrElementTagNameMap>() =>
      createFieldRefWithSync<K, TInput, TOutput>(ctx, getRecord),
    notifyInput,
    notifyChange,

    ...controlProps,
  };
};
