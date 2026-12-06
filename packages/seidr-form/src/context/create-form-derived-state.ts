import { mergeValues } from "@fimbul-works/seidr";
import { deepEqual } from "../utils/path.js";
import type { FormContext, FormDerivedState } from "./types.js";

/**
 * Builds the public read-only `DerivedValue` observables exposed on a `FormInstance`
 * from the underlying internal `FormContext` state atoms.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template [TOutput=TInput] - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @returns {FormDerivedState<TInput>} Read-only derived observables for form consumers
 */
export const createFormDerivedState = <TInput extends Record<string, unknown>, TOutput = TInput>(
  ctx: FormContext<TInput, TOutput>,
): FormDerivedState<TInput> => {
  const values = ctx.valuesState.as((v) => v);
  const initialValues = ctx.initialValuesState.as((v) => v);
  const errors = ctx.errorsMapState.as((v) => v);
  const warnings = ctx.warningsMapState.as((v) => v);
  const rootError = ctx.rootErrorState.as((v) => v);
  const isValid = mergeValues(() => Object.keys(ctx.errorsMapState()).length === 0 && !ctx.rootErrorState(), {
    parents: [ctx.errorsMapState, ctx.rootErrorState],
  });
  const isDirty = mergeValues(() => !deepEqual(ctx.valuesState(), ctx.initialValuesState()), {
    parents: [ctx.valuesState, ctx.initialValuesState],
  });
  const isTouched = ctx.touchedMapState.as((map) => Object.values(map).some(Boolean));
  const isValidating = mergeValues(
    () => ctx.formValidatingCountState() > 0 || Object.values(ctx.validatingMapState()).some(Boolean),
    { parents: [ctx.formValidatingCountState, ctx.validatingMapState] },
  );
  const isSubmitting = ctx.isSubmittingState.as((v) => v);
  const submitCount = ctx.submitCountState.as((v) => v);
  const isSubmitted = ctx.submitCountState.as((count) => count > 0);
  const showValidState = ctx.showValidStateState.as((v) => v);

  return {
    values,
    initialValues,
    errors,
    warnings,
    rootError,
    isValid,
    isDirty,
    isTouched,
    isValidating,
    isSubmitting,
    submitCount,
    isSubmitted,
    showValidState,
  };
};
