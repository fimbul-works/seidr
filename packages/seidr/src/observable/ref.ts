import { isNullish, isUndef } from "@fimbul-works/hvat";
import { TYPE_PROP } from "../constants.js";
import { SeidrError } from "../types.js";
import { defineValueProp } from "../util/define-prop.js";
import { TYPE_REF } from "./constants.js";
import { isRef } from "./type-guards.js";
import type { Ref, RefTarget } from "./types.js";
import { createValue } from "./value.js";

/**
 * Builds a new Ref. Helper to abstract away common logic for createRef and composeRefs.
 * @param initialValue - The initial value of the Ref.
 * @param forwardedRefs - Other Refs to forward updates to.
 * @returns A new Ref handle.
 * @internal
 */
function buildRef<T = any>(initialValue: T | null, forwardedRefs: Ref<T>[] = []): Ref<T> {
  const value = createValue<T | null>(initialValue, { hydrate: false });

  // Access to arguments requires a standard function
  function fn(newValue?: T | null): T | null {
    if (!arguments.length) {
      return value();
    }
    if (!isUndef(newValue)) {
      value(newValue);
      forwardedRefs.forEach((r) => r(newValue));
      return newValue;
    } else {
      throw new SeidrError("Invalid value for Ref");
    }
  }

  // Attach the value property to the function
  const ref = defineValueProp(fn as Ref<T>, TYPE_PROP, TYPE_REF, false);

  // Copy Value properties to Ref handle
  (["watch", "bind", "destroy"] as (keyof Ref)[]).forEach((prop) => defineValueProp(ref, prop, value[prop]));

  return ref;
}

/**
 * Creates a Ref handle.
 *
 * Ref is a convenience wrapper for a non-hydrated Value that holds a reference to a DOM element, object, array, or primitive.
 *
 * @template T - Type of value to reference.
 * @param {T | null} [initialValue=null] - Optional initial value.
 * @returns {Ref<T>} Ref handle.
 */
export function createRef<T = any, R = T extends undefined | null ? never : Ref<T>>(initialValue: T | null = null): R {
  return buildRef<T>(initialValue) as R;
}

/**
 * Composes multiple Refs into a single composite Ref handle.
 *
 * When the composite Ref's value is set, all constituent valid Refs are updated with that value synchronously.
 *
 * @template T - The element/value type being referenced.
 * @param {...(Ref<T> | null | undefined)[]} refs - Refs to compose together.
 * @returns {Ref<T>} A new composite Ref handle.
 */
export function composeRefs<T = any>(...refs: (RefTarget<T> | null | undefined)[]): Ref<T> {
  const validRefs = refs.filter(isRef);

  // If there is an initial non-null value among the refs, initialize and sync with it
  const initialValue = validRefs.find((r) => !isNullish(r()))?.() ?? null;
  if (!isNullish(initialValue)) {
    validRefs.forEach((r) => r(initialValue));
  }

  return buildRef<T>(initialValue, validRefs);
}
