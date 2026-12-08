import type { ArrayElement, ArrayPath, FieldPathValue, FormInstance } from "../types.js";
import { insert } from "./insert.js";

/** Prepends an item to the beginning of an array field. */
export const prepend = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  item: ArrayElement<FieldPathValue<TInput, P>>,
): void => insert(form, path, item, 0);
