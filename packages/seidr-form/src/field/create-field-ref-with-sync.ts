import { createRef, type Ref, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import type { FormContext } from "../context/types.js";
import type { FieldInternalRecord } from "./types.js";

/**
 * Creates a `Ref<SeidrElementTagNameMap[K]>` that automatically tracks mounted DOM elements on
 * the field record returned by `getRecord`, runs an optional client-side DOM synchronization
 * callback, and registers cleanup on `ctx.unmountCleanups`.
 *
 * @template {keyof SeidrElementTagNameMap} K - HTML tag name key in `SeidrElementTagNameMap`
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {() => FieldInternalRecord<unknown, TInput>} getRecord - Lazy accessor for the field's record
 * @param {(el: SeidrElementTagNameMap[K]) => (() => void) | undefined} [syncDom] - Optional client-only DOM synchronization setup
 * @returns {Ref<SeidrElementTagNameMap[K]>} Tracked element reference
 */
export const createFieldRefWithSync = <
  K extends keyof SeidrElementTagNameMap,
  TInput extends Record<string, unknown>,
  TOutput,
>(
  ctx: FormContext<TInput, TOutput>,
  getRecord: () => FieldInternalRecord<unknown, TInput>,
  syncDom?: (el: SeidrElementTagNameMap[K]) => (() => void) | undefined,
): Ref<SeidrElementTagNameMap[K]> => {
  const localRef = createRef<SeidrElementTagNameMap[K], Ref<SeidrElementTagNameMap[K]>>();
  let currentEl: SeidrElementTagNameMap[K] | null = null;
  let currentRecord: FieldInternalRecord<unknown, TInput> | null = null;
  let cleanupSync: (() => void) | undefined;

  const unwatch = localRef.watch((rawEl) => {
    const el = rawEl as SeidrElementTagNameMap[K] | null;
    if (currentEl && currentEl !== el && currentRecord) {
      currentRecord.elements.delete(currentEl);
      if (currentRecord.ref() === currentEl) {
        const fallback = Array.from(currentRecord.elements).at(-1) ?? null;
        currentRecord.ref(fallback);
      }
      cleanupSync?.();
      cleanupSync = undefined;
    }

    currentEl = el;
    if (el) {
      const record = getRecord();
      currentRecord = record;
      record.elements.add(el);
      record.ref(el);
      if (!ctx.server && syncDom) {
        cleanupSync = syncDom(el);
      }
    } else {
      currentRecord = null;
    }
  });

  ctx.unmountCleanups.add(() => {
    cleanupSync?.();
    cleanupSync = undefined;
    unwatch();
    if (currentEl && currentRecord) {
      currentRecord.elements.delete(currentEl);
    }
    currentEl = null;
    currentRecord = null;
  });

  return localRef;
};
