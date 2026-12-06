import { isArr } from "@fimbul-works/hvat";
import { isValue, mergeValues } from "@fimbul-works/seidr";
import { DEFAULT_VALIDATE_ON } from "../constants.js";
import type { FormContext } from "../context/types.js";
import { buildFieldHandle } from "../field/build-field-handle.js";
import { getField } from "../field/get-field.js";
import { getOrCreateRecord } from "../field/get-or-create-record.js";
import type {
  ArrayElement,
  ArrayFieldPath,
  FieldArrayEntry,
  FieldArrayHandle,
  FieldHandle,
  FieldOptions,
  FieldPath,
  FieldPathValue,
  ValidationState,
} from "../types.js";
import { cloneValue, getByPath, normalizePath, setByPath } from "../utils/path.js";
import { normalizeTriggers } from "../validation/normalize-triggers.js";
import { scheduleTriggerValidation } from "../validation/schedule-trigger-validation.js";
import { validateField } from "../validation/validate-field.js";
import { reconcileTracker } from "./reconcile-tracker.js";
import { remapFieldStatesForArray } from "./remap-field-states-for-array.js";
import type { IndexMapper, TrackedArrayEntry } from "./types.js";

/**
 * Creates a reactive `FieldArrayHandle` for `rawPath` providing tracked keyed `entries`,
 * array-level validation observables, structural mutators (`append`, `prepend`, `insert`,
 * `remove`, `swap`, `move`, `replace`, `clear`), and item-level `field(index, subPath)` access.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @template {ArrayFieldPath<TInput> & string} P - Typed array field path
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {P} rawPath - Array field path
 * @returns {FieldArrayHandle<ArrayElement<FieldPathValue<TInput, P>>, TInput>} Reactive array handle
 */
export const createFieldArray = <
  TInput extends Record<string, unknown>,
  TOutput,
  P extends ArrayFieldPath<TInput> & string,
>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: P,
): FieldArrayHandle<ArrayElement<FieldPathValue<TInput, P>>, TInput> => {
  type Item = ArrayElement<FieldPathValue<TInput, P>>;
  const path = normalizePath(rawPath);

  const readArray = (root: TInput): Item[] => {
    const val = getByPath(root, path);
    return isArr<Item>(val) ? val : [];
  };

  const items = ctx.valuesState.as((root) => readArray(root));
  const length = items.as((list) => list.length);
  const entries = items.as((list): FieldArrayEntry<Item>[] => {
    const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, list);
    return tracker.entries.map((entry, index) => ({
      key: entry.key,
      index,
      value: entry.item,
    }));
  });

  const arrErrs = ctx.errorsMapState.as((map) => map[path] ?? []);
  const arrError = arrErrs.as((list) => list[0]);
  const arrWarns = ctx.warningsMapState.as((map) => map[path] ?? []);
  const arrWarning = arrWarns.as((list) => list[0]);
  const isArrValidated = ctx.validatedMapState.as((map) => Boolean(map[path]));
  const arrValidationState = mergeValues<ValidationState | undefined>(
    () => {
      if (arrErrs().length > 0) return "invalid";
      if (isArrValidated() && ctx.showValidStateState()) return "valid";
      return undefined;
    },
    { parents: [arrErrs, isArrValidated, ctx.showValidStateState] },
  );

  const commitArrayMutation = (
    nextItems: Item[],
    nextTracked: TrackedArrayEntry<Item>[],
    mapIndex: IndexMapper,
  ): void => {
    const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, readArray(ctx.valuesState()));
    tracker.entries = nextTracked;
    remapFieldStatesForArray(ctx, path, mapIndex);
    ctx.valuesState(setByPath(ctx.valuesState(), path, nextItems));
    scheduleTriggerValidation(ctx, path, "change");
  };

  const arrayField: FieldArrayHandle<Item, TInput>["field"] = (index, subPath, fieldOpts) => {
    if (!isValue<number>(index)) {
      return getField(
        ctx,
        `${path}.${index}.${subPath}` as FieldPath<TInput> & string,
        fieldOpts as FieldOptions<FieldPathValue<TInput, FieldPath<TInput> & string>, TInput> | undefined,
      ) as unknown as FieldHandle<FieldPathValue<Item, typeof subPath>, TInput>;
    }

    const dynamicName = index.as((idx) => `${path}.${idx}.${subPath}`);
    const dynamicOpts = fieldOpts as FieldOptions<unknown, TInput> | undefined;
    const getDynamicRecord = () => getOrCreateRecord(ctx, dynamicName(), dynamicOpts);

    const initialRec = getDynamicRecord();
    const mountTriggers = normalizeTriggers(
      initialRec.options.validateOn ?? ctx.options.validateOn,
      DEFAULT_VALIDATE_ON,
    );
    if (mountTriggers.has("mount")) {
      void validateField(ctx, dynamicName(), "mount");
    }

    return buildFieldHandle<FieldPathValue<Item, typeof subPath>, TInput, TOutput>(
      ctx,
      dynamicName,
      () => dynamicName(),
      getDynamicRecord,
      dynamicOpts as FieldOptions<FieldPathValue<Item, typeof subPath>, TInput> | undefined,
    );
  };

  return {
    name: path,
    items,
    entries,
    length,
    error: arrError,
    errors: arrErrs,
    warning: arrWarning,
    warnings: arrWarns,
    validationState: arrValidationState,

    append: (item) => {
      const current = readArray(ctx.valuesState());
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, current);
      const cloned = cloneValue(item);
      const nextItems = [...current, cloned];
      const nextTracked = [...tracker.entries, { key: `${path}:${tracker.nextId++}`, item: cloned }];
      commitArrayMutation(nextItems, nextTracked, (i) => i);
    },

    prepend: (item) => {
      const current = readArray(ctx.valuesState());
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, current);
      const cloned = cloneValue(item);
      const nextItems = [cloned, ...current];
      const nextTracked = [{ key: `${path}:${tracker.nextId++}`, item: cloned }, ...tracker.entries];
      commitArrayMutation(nextItems, nextTracked, (i) => i + 1);
    },

    insert: (index, item) => {
      const current = readArray(ctx.valuesState());
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, current);
      const targetIndex = Math.max(0, Math.min(index, current.length));
      const cloned = cloneValue(item);
      const nextItems = [...current.slice(0, targetIndex), cloned, ...current.slice(targetIndex)];
      const nextTracked = [
        ...tracker.entries.slice(0, targetIndex),
        { key: `${path}:${tracker.nextId++}`, item: cloned },
        ...tracker.entries.slice(targetIndex),
      ];
      commitArrayMutation(nextItems, nextTracked, (i) => (i >= targetIndex ? i + 1 : i));
    },

    remove: (index) => {
      const current = readArray(ctx.valuesState());
      if (index < 0 || index >= current.length) {
        return;
      }
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, current);
      const nextItems = current.filter((_, i) => i !== index);
      const nextTracked = tracker.entries.filter((_, i) => i !== index);
      commitArrayMutation(nextItems, nextTracked, (i) => (i === index ? null : i > index ? i - 1 : i));
    },

    swap: (indexA, indexB) => {
      const current = readArray(ctx.valuesState());
      if (indexA === indexB || indexA < 0 || indexB < 0 || indexA >= current.length || indexB >= current.length) {
        return;
      }
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, current);
      const nextItems = [...current];
      const nextTracked = [...tracker.entries];
      [nextItems[indexA], nextItems[indexB]] = [nextItems[indexB]!, nextItems[indexA]!];
      [nextTracked[indexA], nextTracked[indexB]] = [nextTracked[indexB]!, nextTracked[indexA]!];
      commitArrayMutation(nextItems, nextTracked, (i) => (i === indexA ? indexB : i === indexB ? indexA : i));
    },

    move: (from, to) => {
      const current = readArray(ctx.valuesState());
      if (from === to || from < 0 || to < 0 || from >= current.length || to >= current.length) {
        return;
      }
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, current);
      const nextItems = [...current];
      const nextTracked = [...tracker.entries];
      const [movedItem] = nextItems.splice(from, 1);
      const [movedTracked] = nextTracked.splice(from, 1);
      nextItems.splice(to, 0, movedItem!);
      nextTracked.splice(to, 0, movedTracked!);
      commitArrayMutation(nextItems, nextTracked, (i) => {
        if (i === from) return to;
        if (from < to) return i > from && i <= to ? i - 1 : i;
        return i >= to && i < from ? i + 1 : i;
      });
    },

    replace: (nextList) => {
      const cloned = nextList.map((item) => cloneValue(item));
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, readArray(ctx.valuesState()));
      const nextTracked = cloned.map((item) => ({ key: `${path}:${tracker.nextId++}`, item }));
      commitArrayMutation(cloned, nextTracked, () => null);
    },

    clear: () => {
      const tracker = reconcileTracker<Item, TInput, TOutput>(ctx, path, readArray(ctx.valuesState()));
      tracker.entries = [];
      remapFieldStatesForArray(ctx, path, () => null);
      ctx.valuesState(setByPath(ctx.valuesState(), path, []));
      scheduleTriggerValidation(ctx, path, "change");
    },

    field: arrayField,
  };
};
