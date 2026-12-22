import { isTruthy, isUndef } from "@fimbul-works/hvat";
import { type DerivedValue, type ReactiveValue, unwrapValue } from "@fimbul-works/seidr";
import { combineReactive } from "./reactive.js";

export type ARIAValue =
  | ReactiveValue<string>
  | ReactiveValue<string | undefined>
  | ReactiveValue<string | null>
  | ReactiveValue<string | null | undefined>;

export interface ExtractedARIAProps {
  /** Normalized aria-label value. */
  ariaLabel?: ARIAValue;
  /** Normalized aria-labelledby value. */
  ariaLabelledBy?: ARIAValue;
  /** Normalized aria-describedby value. */
  ariaDescribedBy?: ARIAValue;
  /** Normalized aria-errormessage value. */
  ariaErrorMessage?: ARIAValue;
}

export type ARIAPropKeys =
  | "aria-label"
  | "ariaLabel"
  | "aria-labelledby"
  | "ariaLabelledby"
  | "ariaLabelledBy"
  | "aria-describedby"
  | "ariaDescribedby"
  | "ariaDescribedBy"
  | "aria-errormessage"
  | "ariaErrormessage"
  | "ariaErrorMessage";

export type ARIAPropsTuple<T> = [aria: ExtractedARIAProps, rest: Omit<T, ARIAPropKeys>];

/**
 * Extracts and normalizes ARIA labeling and description props across all naming casing
 * variants (kebab-case, camelCase, lowercase), returning a tuple [ariaProps, restProps]
 * so no ARIA keys leak into the clean rest props.
 */
export function extractARIAProps<T extends Record<string, unknown>>(props: T = {} as T): ARIAPropsTuple<T> {
  const {
    "aria-label": ariaLabelKebab,
    ariaLabel,
    "aria-labelledby": ariaLabelledByKebab,
    ariaLabelledby: ariaLabelledByLower,
    ariaLabelledBy: ariaLabelledByCamel,
    "aria-describedby": ariaDescribedByKebab,
    ariaDescribedby: ariaDescribedByLower,
    ariaDescribedBy: ariaDescribedByCamel,
    "aria-errormessage": ariaErrorMessageKebab,
    ariaErrormessage: ariaErrorMessageLower,
    ariaErrorMessage: ariaErrorMessageCamel,
    ...rest
  } = props as T & {
    "aria-label"?: ARIAValue;
    ariaLabel?: ARIAValue;
    "aria-labelledby"?: ARIAValue;
    ariaLabelledby?: ARIAValue;
    ariaLabelledBy?: ARIAValue;
    "aria-describedby"?: ARIAValue;
    ariaDescribedby?: ARIAValue;
    ariaDescribedBy?: ARIAValue;
    "aria-errormessage"?: ARIAValue;
    ariaErrormessage?: ARIAValue;
    ariaErrorMessage?: ARIAValue;
  };

  const extracted: ExtractedARIAProps = {
    ariaLabel: firstDefined(ariaLabelKebab, ariaLabel),
    ariaLabelledBy: firstDefined(ariaLabelledByKebab, ariaLabelledByCamel, ariaLabelledByLower),
    ariaDescribedBy: firstDefined(ariaDescribedByKebab, ariaDescribedByCamel, ariaDescribedByLower),
    ariaErrorMessage: firstDefined(ariaErrorMessageKebab, ariaErrorMessageCamel, ariaErrorMessageLower),
  };

  return [extracted, rest as Omit<T, ARIAPropKeys>];
}

function firstDefined<V>(...values: (V | undefined)[]): V | undefined {
  for (const value of values) {
    if (!isUndef(value)) return value;
  }
  return undefined;
}

/**
 * Extracts a single ARIA prop across its casing aliases (e.g., `["aria-current", "ariaCurrent"]`),
 * returning `[value, rest]` with the first non-`undefined` key's value and all specified keys
 * stripped from `rest`.
 */
export function extractARIAProp<T extends Record<string, unknown>, K extends string>(
  props: T,
  keys: readonly K[],
): [ARIAValue | undefined, Omit<T, K>] {
  let extracted: ARIAValue | undefined;
  const keySet = new Set<string>(keys);
  const rest: Record<string, unknown> = {};

  for (const key of keys) {
    if (isUndef(extracted) && !isUndef(props[key])) {
      extracted = props[key] as ARIAValue;
    }
  }

  for (const [key, val] of Object.entries(props)) {
    if (!keySet.has(key)) {
      rest[key] = val;
    }
  }

  return [extracted, rest as Omit<T, K>];
}

export interface CombineARIALabelledByOptions {
  /** User-provided or explicit aria-labelledby (reactive or scalar). */
  ariaLabelledBy?: ARIAValue;
  /** User-provided or explicit aria-label (reactive or scalar). */
  ariaLabel?: ARIAValue;
  /** Internal component or form control label ID (reactive or scalar). */
  internalLabelId?: ARIAValue;
  /** Associated field ID (reactive or scalar), attached if both custom aria-labelledby and aria-label are present. */
  fieldId?: ARIAValue;
}

/**
 * Combines user-provided `aria-labelledby`, internal label IDs, and the field ID
 * following WAI-ARIA and Kobalte accessibility contracts, returning a static string
 * when no inputs are observable.
 */
export function combineARIALabelledBy(
  options: CombineARIALabelledByOptions,
): string | undefined | DerivedValue<string | undefined> {
  const { ariaLabelledBy, ariaLabel, internalLabelId, fieldId } = options;

  return combineReactive([ariaLabelledBy, ariaLabel, internalLabelId, fieldId], () => {
    const customLabelledBy = unwrapValue(ariaLabelledBy);
    const explicitLabel = unwrapValue(ariaLabel);
    const registeredLabelId = unwrapValue(internalLabelId);
    const inputId = unwrapValue(fieldId);

    const parts = [
      customLabelledBy,
      registeredLabelId,
      (customLabelledBy || registeredLabelId) && explicitLabel != null ? inputId : undefined,
    ].filter(isTruthy);

    return parts.length > 0 ? parts.join(" ") : undefined;
  });
}

export interface CombineARIADescribedByOptions {
  /** User-provided or explicit aria-describedby (reactive or scalar). */
  ariaDescribedBy?: ARIAValue;
  /** Internal component or form control describedBy ID list (reactive or scalar). */
  internalDescribedBy?: ARIAValue;
}

/**
 * Combines internal describedby IDs (descriptions and error messages) with user-provided
 * `aria-describedby` IDs into a space-separated attribute string, returning a static string
 * when no inputs are observable.
 */
export function combineARIADescribedBy(
  options: CombineARIADescribedByOptions,
): string | undefined | DerivedValue<string | undefined> {
  const { ariaDescribedBy, internalDescribedBy } = options;

  return combineReactive([ariaDescribedBy, internalDescribedBy], () => {
    const customDescribedBy = unwrapValue(ariaDescribedBy);
    const formDescribedBy = unwrapValue(internalDescribedBy);

    const parts = [formDescribedBy, customDescribedBy].filter(isTruthy);

    return parts.length > 0 ? parts.join(" ") : undefined;
  });
}
