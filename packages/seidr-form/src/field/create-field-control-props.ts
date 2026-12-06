import { isNullish } from "@fimbul-works/hvat";
import type { DerivedValue, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { setFieldValue } from "../state/set-field-value.js";
import type {
  GenericBindProps,
  NativeCheckboxProps,
  NativeInputProps,
  NativeRadioProps,
  NativeSelectProps,
  NativeTextAreaProps,
} from "../types.js";
import { createFieldRefWithSync } from "./create-field-ref-with-sync.js";
import type { FieldControlPropsBuilders, FieldControlPropsParams } from "./types.js";

const syncTextValueDom =
  (stringValue: DerivedValue<string>) => (el: SeidrElementTagNameMap["input"] | SeidrElementTagNameMap["textarea"]) =>
    stringValue.bind((str) => {
      if (el.value !== str) {
        el.value = str;
      }
    });

const syncSelectValueDom = (stringValue: DerivedValue<string>) => (el: SeidrElementTagNameMap["select"]) => {
  const apply = (str: string) => {
    if (el.value !== str) {
      el.value = str;
    }
  };
  const unbind = stringValue.bind(apply);
  // Re-apply after child <option> elements finish mounting
  queueMicrotask(() => apply(stringValue()));
  return unbind;
};

/**
 * Builds native DOM control prop builders (`inputProps`, `textareaProps`, `selectProps`,
 * `checkboxProps`, `radioProps`) and generic custom-control `bindProps` for a field handle.
 *
 * @template TVal - Field value type
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FieldControlPropsParams<TVal, TInput, TOutput>} params - Field reactive observables and handlers
 * @returns {FieldControlPropsBuilders<TVal>} Collection of control prop builders
 */
export const createFieldControlProps = <TVal, TInput extends Record<string, unknown>, TOutput>(
  params: FieldControlPropsParams<TVal, TInput, TOutput>,
): FieldControlPropsBuilders<TVal> => {
  const {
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
  } = params;

  const syncText = syncTextValueDom(stringValue);
  const syncSelect = syncSelectValueDom(stringValue);

  return {
    inputProps: (): NativeInputProps => ({
      name: nameProp,
      value: stringValue,
      ariaInvalid,
      dataInvalid,
      dataValid,
      ref: createFieldRefWithSync<"input", TInput, TOutput>(ctx, getRecord, syncText),
      oninput: (e) => {
        const target = e.target as HTMLInputElement | null;
        if (target) {
          setFieldValue(ctx, getPath(), target.value as TVal, "input");
        }
      },
      onchange: (e) => {
        const target = e.target as HTMLInputElement | null;
        if (target) {
          setFieldValue(ctx, getPath(), target.value as TVal, "change");
        }
      },
      onblur: () => handleBlur(),
    }),

    textareaProps: (): NativeTextAreaProps => ({
      name: nameProp,
      value: stringValue,
      ariaInvalid,
      dataInvalid,
      dataValid,
      ref: createFieldRefWithSync<"textarea", TInput, TOutput>(ctx, getRecord, syncText),
      oninput: (e) => {
        const target = e.target as HTMLTextAreaElement | null;
        if (target) {
          setFieldValue(ctx, getPath(), target.value as TVal, "input");
        }
      },
      onchange: (e) => {
        const target = e.target as HTMLTextAreaElement | null;
        if (target) {
          setFieldValue(ctx, getPath(), target.value as TVal, "change");
        }
      },
      onblur: () => handleBlur(),
    }),

    selectProps: (): NativeSelectProps => ({
      name: nameProp,
      value: stringValue,
      ariaInvalid,
      dataInvalid,
      dataValid,
      ref: createFieldRefWithSync<"select", TInput, TOutput>(ctx, getRecord, syncSelect),
      onchange: (e) => {
        const target = e.target as HTMLSelectElement | null;
        if (target) {
          setFieldValue(ctx, getPath(), target.value as TVal, "change");
        }
      },
      onblur: () => handleBlur(),
    }),

    checkboxProps: (): NativeCheckboxProps => {
      const checked = value.as((v) => Boolean(v));
      return {
        type: "checkbox",
        name: nameProp,
        checked,
        ariaInvalid,
        dataInvalid,
        dataValid,
        ref: createFieldRefWithSync<"input", TInput, TOutput>(ctx, getRecord, (el) =>
          checked.bind((isChecked) => {
            if (el.checked !== isChecked) {
              el.checked = isChecked;
            }
          }),
        ),
        onchange: (e) => {
          const target = e.target as HTMLInputElement | null;
          if (target) {
            setFieldValue(ctx, getPath(), Boolean(target.checked) as TVal, "change");
          }
        },
        onblur: () => handleBlur(),
      };
    },

    radioProps: (radioValue: string): NativeRadioProps => {
      const checked = value.as((v) => !isNullish(v) && String(v) === radioValue);
      return {
        type: "radio",
        name: nameProp,
        value: radioValue,
        checked,
        ariaInvalid,
        dataInvalid,
        dataValid,
        ref: createFieldRefWithSync<"input", TInput, TOutput>(ctx, getRecord, (el) =>
          checked.bind((isChecked) => {
            if (el.checked !== isChecked) {
              el.checked = isChecked;
            }
          }),
        ),
        onchange: (e) => {
          const target = e.target as HTMLInputElement | null;
          if (target?.checked) {
            setFieldValue(ctx, getPath(), radioValue as TVal, "change");
          }
        },
        onblur: () => handleBlur(),
      };
    },

    bindProps: <K extends keyof SeidrElementTagNameMap = keyof SeidrElementTagNameMap>(): GenericBindProps<
      TVal,
      K
    > => ({
      name: nameProp,
      value,
      onChange: (next) => setFieldValue(ctx, getPath(), next, "change"),
      validationState,
      errorMessage: fieldError,
      ariaInvalid,
      dataInvalid,
      dataValid,
      ref: createFieldRefWithSync<K, TInput, TOutput>(ctx, getRecord),
      onblur: () => handleBlur(),
    }),
  };
};
