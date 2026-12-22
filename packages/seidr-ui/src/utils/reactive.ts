import {
  type DerivedValue,
  isObservable,
  isValue,
  mergeValues,
  type Observable,
  type ObservableValue,
  type ReactiveValue,
} from "@fimbul-works/seidr";

/**
 * Boolean value that may be static, undefined, or reactive.
 */
export type ReactiveBoolean = ReactiveValue<boolean> | ObservableValue<boolean | undefined> | undefined;

/**
 * Maps a static or reactive value through a transform function without allocating
 * a derived observable when the input is static.
 *
 * @template T - Underlying input value type
 * @template R - Transformed output type
 * @param {T | Observable<T>} val - Static scalar or reactive observable
 * @param {(v: T) => R} fn - Transform function
 * @returns {R | DerivedValue<R>} Transformed static value or derived observable
 */
export function mapReactive<T, R>(val: T | Observable<T>, fn: (v: T) => R): R | DerivedValue<R> {
  if (isValue<T>(val)) {
    return val.as(fn);
  }
  if (isObservable<T>(val)) {
    return mergeValues(() => fn(val()), { parents: [val] });
  }
  return fn(val);
}

/**
 * Combines multiple potentially reactive sources through a computation function,
 * returning a static value when zero sources are observable.
 *
 * @template R - Return type
 * @param {readonly unknown[]} sources - Candidate dependencies (static values ignored)
 * @param {() => R} fn - Computation function
 * @returns {R | DerivedValue<R>} Static result or derived observable
 */
export function combineReactive<R>(sources: readonly unknown[], fn: () => R): R | DerivedValue<R> {
  const parents = sources.filter((source): source is Observable => isObservable(source));
  if (parents.length === 0) {
    return fn();
  }
  if (parents.length === 1 && isValue(parents[0])) {
    return parents[0].as(() => fn());
  }
  return mergeValues(fn, { parents });
}

/**
 * Derives a suffixed ID string (`${baseId}-${suffix}`) while keeping static IDs static.
 *
 * @param {ReactiveValue<string>} baseId - Base ID string or observable
 * @param {string} suffix - Suffix to append after `-`
 * @returns {string | DerivedValue<string>} Static ID string or derived observable
 */
export function deriveId(baseId: ReactiveValue<string>, suffix: string): string | DerivedValue<string> {
  return mapReactive<string, string>(baseId, (id) => `${id}-${suffix}`);
}

/**
 * Computes a logical OR across static or reactive boolean values without creating
 * observables when all inputs are static or any static input is already `true`.
 *
 * @param {...ReactiveBoolean[]} values - Boolean values or observables to OR together
 * @returns {boolean | DerivedValue<boolean>} Static boolean or derived observable
 */
export function orReactive(...values: ReactiveBoolean[]): boolean | DerivedValue<boolean> {
  const observables: ObservableValue<boolean | undefined>[] = [];

  for (const val of values) {
    if (isValue<boolean | undefined>(val)) {
      observables.push(val);
    } else if (val) {
      return true;
    }
  }

  if (observables.length === 0) {
    return false;
  }

  if (observables.length === 1) {
    return observables[0].as(Boolean);
  }

  return mergeValues(() => observables.some((obs) => Boolean(obs())), { parents: observables });
}

/**
 * Maps a static or reactive boolean to a presence-only HTML `data-*` attribute (`""` or `undefined`).
 *
 * @param {ReactiveBoolean} val - Boolean flag or observable
 * @returns {"" | undefined | DerivedValue<"" | undefined>} Static or derived attribute value
 */
export function toDataAttr(val: ReactiveBoolean): "" | undefined | DerivedValue<"" | undefined> {
  return mapReactive<boolean | undefined, "" | undefined>(val, (v) => (v ? "" : undefined));
}

/**
 * Maps a static or reactive boolean to an inverted presence-only HTML `data-*` attribute (`""` when falsy).
 *
 * @param {ReactiveBoolean} val - Boolean flag or observable
 * @returns {"" | undefined | DerivedValue<"" | undefined>} Static or derived attribute value
 */
export function toDataAttrInverted(val: ReactiveBoolean): "" | undefined | DerivedValue<"" | undefined> {
  return mapReactive<boolean | undefined, "" | undefined>(val, (v) => (!v ? "" : undefined));
}

/**
 * Maps a static or reactive boolean to an optional ARIA boolean token (`"true"` or `undefined`).
 *
 * @param {ReactiveBoolean} val - Boolean flag or observable
 * @returns {"true" | undefined | DerivedValue<"true" | undefined>} Static or derived ARIA token
 */
export function toARIABool(val: ReactiveBoolean): "true" | undefined | DerivedValue<"true" | undefined> {
  return mapReactive<boolean | undefined, "true" | undefined>(val, (v) => (v ? "true" : undefined));
}

/**
 * Exposes a static value as-is (zero allocation) and wraps any writable `Value<T>`
 * in a read-only `DerivedValue<T>` while preserving existing `DerivedValue<T>` instances.
 *
 * @template T - Value type
 * @param {ReactiveValue<T>} val - Static value or reactive observable
 * @returns {T | DerivedValue<T>} Static value or read-only derived observable
 */
export function toReadOnlyReactive<T>(val: ReactiveValue<T>): T | DerivedValue<T> {
  if (isValue<T>(val)) {
    return val.isDerived ? (val as DerivedValue<T>) : val.as((v) => v);
  }
  return val as T;
}

/**
 * Maps a static or reactive boolean to a strict ARIA boolean token (`"true"` or `"false"`).
 *
 * @param {ReactiveBoolean} val - Boolean flag or observable
 * @returns {"true" | "false" | DerivedValue<"true" | "false">} Static or derived ARIA token
 */
export function toARIABoolStrict(val: ReactiveBoolean): "true" | "false" | DerivedValue<"true" | "false"> {
  return mapReactive<boolean | undefined, "true" | "false">(val, (v) => (v ? "true" : "false"));
}
