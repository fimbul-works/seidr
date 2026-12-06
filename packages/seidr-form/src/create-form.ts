import { isArr, isFn, isNullish, isObj, isPromLike, isStr, isUndef } from "@fimbul-works/hvat";
import {
  createRef,
  createValue,
  getComponentScope,
  isServer,
  isValue,
  mergeValues,
  onUnmounted,
  type ReactiveValue,
  type Ref,
  type Value,
} from "@fimbul-works/seidr";
import { isStandardSchema, issuePathToDotPath } from "./standard-schema.js";
import type {
  ArrayElement,
  ArrayFieldPath,
  CreateFormOptions,
  FieldArrayEntry,
  FieldArrayHandle,
  FieldHandle,
  FieldOptions,
  FieldPath,
  FieldPathValue,
  FieldValidationResult,
  FieldValidator,
  FieldValidatorFn,
  FormElementProps,
  FormInstance,
  FormValidationResult,
  GenericBindProps,
  NativeCheckboxProps,
  NativeInputProps,
  NativeRadioProps,
  NativeSelectProps,
  NativeTextAreaProps,
  ValidationState,
  ValidationTrigger,
} from "./types.js";
import { type DebouncedFunction, debounce } from "./utils/debounce.js";
import { focusFieldElement } from "./utils/focus.js";
import { cloneValue, deepEqual, getByPath, normalizePath, setByPath } from "./utils/path.js";

const DEFAULT_VALIDATE_ON: ValidationTrigger[] = ["submit"];
const DEFAULT_REVALIDATE_ON: ValidationTrigger[] = ["change"];

const thenMaybe = <A, B>(value: A | Promise<A>, fn: (resolved: A) => B | Promise<B>): B | Promise<B> => {
  if (isPromLike<A>(value)) {
    return value.then(fn) as Promise<B>;
  }
  return fn(value);
};

const allMaybe = <T>(items: Array<T | Promise<T>>): T[] | Promise<T[]> => {
  if (items.length === 1) {
    const first = items[0]!;
    return isPromLike<T>(first) ? (first.then((resolved) => [resolved]) as Promise<T[]>) : [first];
  }
  if (items.some((item) => isPromLike<T>(item))) {
    return Promise.all(items);
  }
  return items as T[];
};

const markValuePathsValidated = (node: unknown, prefix: string, target: Record<string, boolean>): void => {
  if (isNullish(node) || typeof node !== "object") {
    if (prefix) {
      target[prefix] = true;
    }
    return;
  }
  if (isArr(node)) {
    if (prefix) {
      target[prefix] = true;
    }
    for (let i = 0; i < node.length; i++) {
      const nextPrefix = prefix ? `${prefix}.${i}` : `${i}`;
      markValuePathsValidated(node[i], nextPrefix, target);
    }
    return;
  }
  const proto = Object.getPrototypeOf(node);
  if (proto !== null && proto !== Object.prototype) {
    if (prefix) {
      target[prefix] = true;
    }
    return;
  }
  if (prefix) {
    target[prefix] = true;
  }
  for (const key of Object.keys(node)) {
    const nextPrefix = prefix ? `${prefix}.${key}` : key;
    markValuePathsValidated((node as Record<string, unknown>)[key], nextPrefix, target);
  }
};

const normalizeTriggers = (
  value: ValidationTrigger | ValidationTrigger[] | undefined,
  fallback: ValidationTrigger[],
): Set<ValidationTrigger> => {
  if (isUndef(value)) {
    return new Set(fallback);
  }
  return new Set(isArr(value) ? value : [value]);
};

const toMessages = (message: string | string[] | undefined): string[] => {
  if (isUndef(message)) {
    return [];
  }
  if (isStr(message)) {
    return message.length > 0 ? [message] : [];
  }
  return message.filter((item) => isStr(item) && item.length > 0);
};

const mergeBuckets = (...buckets: Array<ReadonlyMap<string, string[]>>): Record<string, string[]> => {
  const result: Record<string, string[]> = {};
  for (const bucket of buckets) {
    for (const [path, list] of bucket.entries()) {
      if (list.length === 0) {
        continue;
      }
      const target = (result[path] ??= []);
      for (const msg of list) {
        if (!target.includes(msg)) {
          target.push(msg);
        }
      }
    }
  }
  return result;
};

interface ParsedFormOutcome {
  errors: Map<string, string[]>;
  warnings: Map<string, string[]>;
  rootError: string | undefined;
  hasCoercedOutput: boolean;
  output: unknown;
}

const emptyFormOutcome = (): ParsedFormOutcome => ({
  errors: new Map(),
  warnings: new Map(),
  rootError: undefined,
  hasCoercedOutput: false,
  output: undefined,
});

const appendBucketMessage = (bucket: Map<string, string[]>, path: string, msg: string): void => {
  if (!msg) {
    return;
  }
  const existing = bucket.get(path);
  if (existing) {
    if (!existing.includes(msg)) {
      existing.push(msg);
    }
  } else {
    bucket.set(path, [msg]);
  }
};

const applyMessageRecord = (bucket: Map<string, string[]>, record: Record<string, string | string[]>): void => {
  for (const [rawKey, msg] of Object.entries(record)) {
    const path = normalizePath(rawKey);
    if (!path) {
      continue;
    }
    for (const entry of toMessages(msg)) {
      appendBucketMessage(bucket, path, entry);
    }
  }
};

const parseCustomFormResult = (raw: unknown): ParsedFormOutcome => {
  const parsed = emptyFormOutcome();
  if (isNullish(raw) || !isObj(raw)) {
    return parsed;
  }

  const candidate = raw as FormValidationResult<unknown> & Record<string, unknown>;
  const isStructured =
    ("errors" in candidate && (isObj(candidate.errors) || isUndef(candidate.errors))) ||
    ("warnings" in candidate && (isObj(candidate.warnings) || isUndef(candidate.warnings))) ||
    "rootError" in candidate ||
    "values" in candidate;

  if (isStructured) {
    if (isObj(candidate.errors)) {
      applyMessageRecord(parsed.errors, candidate.errors as Record<string, string | string[]>);
    }
    if (isObj(candidate.warnings)) {
      applyMessageRecord(parsed.warnings, candidate.warnings as Record<string, string | string[]>);
    }
    if (isStr(candidate.rootError) && candidate.rootError.length > 0) {
      parsed.rootError = candidate.rootError;
    }
    if ("values" in candidate && !isUndef(candidate.values)) {
      parsed.hasCoercedOutput = true;
      parsed.output = candidate.values;
    }
    return parsed;
  }

  for (const [rawKey, val] of Object.entries(candidate)) {
    if (!isStr(val) || val.length === 0) {
      continue;
    }
    if (rawKey === "" || rawKey === "_root") {
      parsed.rootError ??= val;
    } else {
      appendBucketMessage(parsed.errors, normalizePath(rawKey), val);
    }
  }
  return parsed;
};

interface ParsedFieldOutcome {
  errors: string[];
  warnings: string[];
}

const parseFieldOutcome = (raw: unknown): ParsedFieldOutcome => {
  if (isNullish(raw)) {
    return { errors: [], warnings: [] };
  }
  if (isStr(raw)) {
    return { errors: raw.length > 0 ? [raw] : [], warnings: [] };
  }
  if (isObj(raw)) {
    const obj = raw as FieldValidationResult;
    const errors = isStr(obj.error) && obj.error.length > 0 ? [obj.error] : [];
    const warnings = isStr(obj.warning) && obj.warning.length > 0 ? [obj.warning] : [];
    return { errors, warnings };
  }
  return { errors: [], warnings: [] };
};

interface FieldInternalRecord<TValue = unknown, TValues extends Record<string, unknown> = Record<string, unknown>> {
  path: string;
  options: FieldOptions<TValue, TValues>;
  showValidOverride: Value<boolean | undefined>;
  ref: Ref<HTMLElement>;
  elements: Set<HTMLElement>;
  seq: number;
  abortController: AbortController | null;
  debouncedRun: DebouncedFunction<[ValidationTrigger]> | null;
  debouncedWarnRun: DebouncedFunction<[]> | null;
  debouncedMs: number;
  handle: FieldHandle<TValue, TValues> | null;
}

interface TrackedArrayEntry<TItem> {
  key: string;
  item: TItem;
}

interface ArrayTracker<TItem> {
  entries: TrackedArrayEntry<TItem>[];
  nextId: number;
}

const setMapFlag = (state: Value<Record<string, boolean>>, path: string, flag: boolean): void => {
  const prev = state();
  if (Boolean(prev[path]) === flag) {
    return;
  }
  if (flag) {
    state({ ...prev, [path]: true });
  } else {
    const next = { ...prev };
    delete next[path];
    state(next);
  }
};

const remapPathPrefix = (
  fullPath: string,
  arrayPath: string,
  mapIndex: (oldIdx: number) => number | null,
): string | null => {
  const prefix = `${arrayPath}.`;
  if (!fullPath.startsWith(prefix)) {
    return fullPath;
  }
  const rest = fullPath.slice(prefix.length);
  const dotIdx = rest.indexOf(".");
  const idxSegment = dotIdx === -1 ? rest : rest.slice(0, dotIdx);
  if (!/^(0|[1-9]\d*)$/.test(idxSegment)) {
    return fullPath;
  }
  const oldIndex = Number(idxSegment);
  const nextIndex = mapIndex(oldIndex);
  if (nextIndex === null) {
    return null;
  }
  const suffix = dotIdx === -1 ? "" : rest.slice(dotIdx);
  return `${prefix}${nextIndex}${suffix}`;
};

const remapMessageMap = (
  source: Map<string, string[]>,
  arrayPath: string,
  mapIndex: (oldIdx: number) => number | null,
): void => {
  const snapshot = Array.from(source.entries());
  for (const [key] of snapshot) {
    if (key.startsWith(`${arrayPath}.`)) {
      source.delete(key);
    }
  }
  for (const [key, val] of snapshot) {
    if (!key.startsWith(`${arrayPath}.`)) {
      continue;
    }
    const nextKey = remapPathPrefix(key, arrayPath, mapIndex);
    if (nextKey !== null) {
      source.set(nextKey, val);
    }
  }
};

const remapBooleanState = (
  state: Value<Record<string, boolean>>,
  arrayPath: string,
  mapIndex: (oldIdx: number) => number | null,
): void => {
  const prev = state();
  let changed = false;
  const next: Record<string, boolean> = {};
  for (const [key, val] of Object.entries(prev)) {
    if (!key.startsWith(`${arrayPath}.`)) {
      next[key] = val;
      continue;
    }
    changed = true;
    const remapped = remapPathPrefix(key, arrayPath, mapIndex);
    if (remapped !== null) {
      next[remapped] = val;
    }
  }
  if (changed) {
    state(next);
  }
};

/**
 * Creates a reactive form controller supporting Standard Schema v1 validation,
 * synchronous and debounced asynchronous validators, non-blocking warnings,
 * native DOM control props, dynamic arrays, and Seidr UI integration.
 *
 * @template {Record<string, unknown>} TInput
 * @template [TOutput=TInput]
 * @param {CreateFormOptions<TInput, TOutput>} options - Form configuration and validation handlers
 * @returns {FormInstance<TInput, TOutput>} Reactive form controller
 */
let nextAnonymousFormId = 1;

export const createForm = <TInput extends Record<string, unknown>, TOutput = TInput>(
  options: CreateFormOptions<TInput, TOutput>,
): FormInstance<TInput, TOutput> => {
  const server = isServer();
  const hasComponentScope = Boolean(getComponentScope());
  const anonFormId = hasComponentScope ? 0 : nextAnonymousFormId++;
  let anonStateSeq = 0;

  const createInternalValue = <V>(init: V): Value<V> =>
    hasComponentScope
      ? createValue<V>(init)
      : createValue<V>(init, { id: `seidr-form-${anonFormId}-${++anonStateSeq}`, hydrate: false });

  const initialValuesState = createInternalValue<TInput>(cloneValue(options.initialValues));
  const valuesState = createInternalValue<TInput>(cloneValue(options.initialValues));
  const errorsMapState = createInternalValue<Record<string, string[]>>({});
  const warningsMapState = createInternalValue<Record<string, string[]>>({});
  const rootErrorState = createInternalValue<string | undefined>(undefined);
  const touchedMapState = createInternalValue<Record<string, boolean>>({});
  const validatedMapState = createInternalValue<Record<string, boolean>>({});
  const validatingMapState = createInternalValue<Record<string, boolean>>({});
  const formValidatingCountState = createInternalValue<number>(0);
  const isSubmittingState = createInternalValue<boolean>(false);
  const submitCountState = createInternalValue<number>(0);
  const showValidStateState = createInternalValue<boolean>(options.showValidState ?? true);

  // Separated buckets prevent form schemas, field validators, and manual errors from clobbering each other.
  const formErrors = new Map<string, string[]>();
  const fieldErrors = new Map<string, string[]>();
  const manualErrors = new Map<string, string[]>();

  const formWarnings = new Map<string, string[]>();
  const fieldWarnings = new Map<string, string[]>();
  const manualWarnings = new Map<string, string[]>();

  const fieldRecords = new Map<string, FieldInternalRecord<unknown, TInput>>();
  const arrayTrackers = new Map<string, ArrayTracker<unknown>>();
  const unmountCleanups = new Set<() => void>();

  let formValidationSeq = 0;
  let formAbortController: AbortController | null = null;
  let lastValidatedOutput: TOutput | undefined;
  let disposed = false;

  const syncErrorsState = (): void => {
    const next = mergeBuckets(formErrors, fieldErrors, manualErrors);
    if (!deepEqual(errorsMapState(), next)) {
      errorsMapState(next);
    }
  };

  const syncWarningsState = (): void => {
    const next = mergeBuckets(formWarnings, fieldWarnings, manualWarnings);
    if (!deepEqual(warningsMapState(), next)) {
      warningsMapState(next);
    }
  };

  const values = valuesState.as((v) => v);
  const initialValues = initialValuesState.as((v) => v);
  const errors = errorsMapState.as((v) => v);
  const warnings = warningsMapState.as((v) => v);
  const rootError = rootErrorState.as((v) => v);
  const isValid = mergeValues(() => Object.keys(errorsMapState()).length === 0 && !rootErrorState(), {
    parents: [errorsMapState, rootErrorState],
  });
  const isDirty = mergeValues(() => !deepEqual(valuesState(), initialValuesState()), {
    parents: [valuesState, initialValuesState],
  });
  const isTouched = touchedMapState.as((map) => Object.values(map).some(Boolean));
  const isValidating = mergeValues(
    () => formValidatingCountState() > 0 || Object.values(validatingMapState()).some(Boolean),
    { parents: [formValidatingCountState, validatingMapState] },
  );
  const isSubmitting = isSubmittingState.as((v) => v);
  const submitCount = submitCountState.as((v) => v);
  const isSubmitted = submitCountState.as((count) => count > 0);
  const showValidState = showValidStateState.as((v) => v);

  const runFormValidators = (
    currentValues: TInput,
    signal: AbortSignal,
  ): ParsedFormOutcome | Promise<ParsedFormOutcome> => {
    const tasks: Array<ParsedFormOutcome | Promise<ParsedFormOutcome>> = [];

    if (options.schema) {
      const std = options.schema["~standard"];
      const res = std.validate(currentValues);
      tasks.push(
        thenMaybe(res, (validated) => {
          const outcome = emptyFormOutcome();
          if (validated.issues && validated.issues.length > 0) {
            for (const issue of validated.issues) {
              const dotPath = normalizePath(issuePathToDotPath(issue.path));
              if (!dotPath) {
                outcome.rootError ??= issue.message;
              } else {
                appendBucketMessage(outcome.errors, dotPath, issue.message);
              }
            }
          } else if (!validated.issues) {
            outcome.hasCoercedOutput = true;
            outcome.output = validated.value;
          }
          return outcome;
        }),
      );
    }

    if (options.validate) {
      tasks.push(thenMaybe(options.validate(currentValues, { signal }), parseCustomFormResult));
    }

    if (options.warn) {
      tasks.push(
        thenMaybe(options.warn(currentValues, { signal }), (raw) => {
          const parsed = parseCustomFormResult(raw);
          // Move bare map results from `warn` into warnings instead of blocking errors
          for (const [k, msgs] of parsed.errors.entries()) {
            for (const m of msgs) {
              appendBucketMessage(parsed.warnings, k, m);
            }
          }
          parsed.errors.clear();
          return parsed;
        }),
      );
    }

    if (tasks.length === 0) {
      return {
        ...emptyFormOutcome(),
        hasCoercedOutput: true,
        output: cloneValue(currentValues),
      };
    }

    return thenMaybe(allMaybe(tasks), (outcomes) => {
      const merged = emptyFormOutcome();
      for (const item of outcomes) {
        for (const [k, msgs] of item.errors.entries()) {
          for (const msg of msgs) {
            appendBucketMessage(merged.errors, k, msg);
          }
        }
        for (const [k, msgs] of item.warnings.entries()) {
          for (const msg of msgs) {
            appendBucketMessage(merged.warnings, k, msg);
          }
        }
        if (item.rootError && !merged.rootError) {
          merged.rootError = item.rootError;
        }
        if (item.hasCoercedOutput) {
          merged.hasCoercedOutput = true;
          merged.output = item.output;
        }
      }
      return merged;
    });
  };

  const evaluateFieldValidators = (
    validators: FieldValidator<unknown, TInput> | FieldValidator<unknown, TInput>[] | undefined,
    fieldValue: unknown,
    allValues: TInput,
    signal: AbortSignal,
    path: string,
  ): ParsedFieldOutcome | Promise<ParsedFieldOutcome> => {
    if (!validators) {
      return { errors: [], warnings: [] };
    }
    const list = isArr(validators) ? validators : [validators];
    const tasks = list.map((validator): ParsedFieldOutcome | Promise<ParsedFieldOutcome> => {
      if (isStandardSchema(validator)) {
        return thenMaybe(validator["~standard"].validate(fieldValue), (res) => {
          if (res.issues && res.issues.length > 0) {
            return { errors: res.issues.map((i) => i.message), warnings: [] };
          }
          return { errors: [], warnings: [] };
        });
      }
      return thenMaybe(validator(fieldValue, { values: allValues, signal, path }), parseFieldOutcome);
    });

    return thenMaybe(allMaybe(tasks), (results) => {
      const errorsAcc: string[] = [];
      const warningsAcc: string[] = [];
      for (const res of results) {
        for (const err of res.errors) {
          if (!errorsAcc.includes(err)) {
            errorsAcc.push(err);
          }
        }
        for (const warnMsg of res.warnings) {
          if (!warningsAcc.includes(warnMsg)) {
            warningsAcc.push(warnMsg);
          }
        }
      }
      return { errors: errorsAcc, warnings: warningsAcc };
    });
  };

  const evaluateFieldWarningsOnly = (path: string): void => {
    const record = fieldRecords.get(path);
    const hasFieldWarn = Boolean(record?.options.warn);
    const hasFormWarn = Boolean(options.warn);
    if (!hasFieldWarn && !hasFormWarn) {
      return;
    }

    const currentValues = valuesState();
    const fieldValue = getByPath(currentValues, path);
    const controller = new AbortController();

    const fieldTask = record?.options.warn
      ? evaluateFieldValidators(
          record.options.warn as FieldValidatorFn<unknown, TInput>[],
          fieldValue,
          currentValues,
          controller.signal,
          path,
        )
      : { errors: [], warnings: [] };

    const formWarnTask = options.warn
      ? thenMaybe(options.warn(currentValues, { signal: controller.signal }), parseCustomFormResult)
      : emptyFormOutcome();

    const finish = ([fieldRes, formRes]: [ParsedFieldOutcome, ParsedFormOutcome]): void => {
      if (disposed) {
        return;
      }
      const nextWarn = [...fieldRes.warnings, ...fieldRes.errors];
      const nextMapVal = nextWarn.length > 0 ? nextWarn : undefined;
      if (nextMapVal) {
        fieldWarnings.set(path, nextMapVal);
      } else {
        fieldWarnings.delete(path);
      }

      if (hasFormWarn) {
        const formWarnForField = formRes.warnings.get(path) ?? formRes.errors.get(path);
        if (formWarnForField && formWarnForField.length > 0) {
          formWarnings.set(path, formWarnForField);
        } else {
          formWarnings.delete(path);
        }
      }
      syncWarningsState();
    };

    const combined = allMaybe<ParsedFieldOutcome | ParsedFormOutcome>([fieldTask, formWarnTask]);
    thenMaybe(combined, (arr) => finish(arr as [ParsedFieldOutcome, ParsedFormOutcome]));
  };

  const cancelPendingDebounced = (record: FieldInternalRecord<unknown, TInput> | undefined): void => {
    if (!record) {
      return;
    }
    record.debouncedRun?.cancel();
    record.debouncedWarnRun?.cancel();
  };

  const validateField = (rawPath: string, _trigger: ValidationTrigger = "change"): Promise<boolean> => {
    const path = normalizePath(rawPath);
    if (disposed) {
      return Promise.resolve(false);
    }

    const record = fieldRecords.get(path);
    if (record) {
      record.abortController?.abort();
      record.abortController = new AbortController();
      record.seq += 1;
    }

    const seq = record?.seq ?? 0;
    const signal = record?.abortController?.signal ?? new AbortController().signal;
    const currentValues = valuesState();
    const fieldValue = getByPath(currentValues, path);

    const fieldValidateTask = record?.options.validate
      ? evaluateFieldValidators(record.options.validate, fieldValue, currentValues, signal, path)
      : { errors: [], warnings: [] };

    const fieldWarnTask = record?.options.warn
      ? evaluateFieldValidators(
          record.options.warn as FieldValidatorFn<unknown, TInput>[],
          fieldValue,
          currentValues,
          signal,
          path,
        )
      : { errors: [], warnings: [] };

    const formTask = runFormValidators(currentValues, signal);
    const anyAsync = isPromLike(fieldValidateTask) || isPromLike(fieldWarnTask) || isPromLike(formTask);

    if (anyAsync) {
      setMapFlag(validatingMapState, path, true);
    }

    const commit = ([fieldRes, warnRes, formRes]: [
      ParsedFieldOutcome,
      ParsedFieldOutcome,
      ParsedFormOutcome,
    ]): boolean => {
      if (disposed || signal.aborted || (record && seq !== record.seq)) {
        if (anyAsync && record && seq === record.seq) {
          setMapFlag(validatingMapState, path, false);
        }
        return false;
      }

      if (anyAsync) {
        setMapFlag(validatingMapState, path, false);
      }

      if (fieldRes.errors.length > 0) {
        fieldErrors.set(path, fieldRes.errors);
      } else {
        fieldErrors.delete(path);
      }

      const combinedFieldWarnings = [...fieldRes.warnings, ...warnRes.warnings, ...warnRes.errors];
      if (combinedFieldWarnings.length > 0) {
        fieldWarnings.set(path, combinedFieldWarnings);
      } else {
        fieldWarnings.delete(path);
      }

      const validatedSnapshot = validatedMapState();
      const errorsSnapshot = errorsMapState();
      const targetFormErr = formRes.errors.get(path);
      if (targetFormErr && targetFormErr.length > 0) {
        formErrors.set(path, targetFormErr);
      } else {
        formErrors.delete(path);
      }

      // Refresh already-validated or errored sibling fields so cross-field rules clear stale errors
      for (const candidatePath of new Set([
        ...Object.keys(validatedSnapshot),
        ...Object.keys(errorsSnapshot),
        ...formRes.errors.keys(),
      ])) {
        if (candidatePath === path) {
          continue;
        }
        if (!validatedSnapshot[candidatePath] && !errorsSnapshot[candidatePath]?.length) {
          continue;
        }
        const siblingErr = formRes.errors.get(candidatePath);
        if (siblingErr && siblingErr.length > 0) {
          formErrors.set(candidatePath, siblingErr);
        } else {
          formErrors.delete(candidatePath);
        }
      }

      const targetFormWarn = formRes.warnings.get(path);
      if (targetFormWarn && targetFormWarn.length > 0) {
        formWarnings.set(path, targetFormWarn);
      } else {
        formWarnings.delete(path);
      }

      setMapFlag(validatedMapState, path, true);
      syncErrorsState();
      syncWarningsState();

      const resolvedErrors = errorsMapState()[path];
      return !resolvedErrors || resolvedErrors.length === 0;
    };

    try {
      const combined = allMaybe<ParsedFieldOutcome | ParsedFormOutcome>([fieldValidateTask, fieldWarnTask, formTask]);
      const outcome = thenMaybe(combined, (arr) =>
        commit(arr as [ParsedFieldOutcome, ParsedFieldOutcome, ParsedFormOutcome]),
      );
      return isPromLike<boolean>(outcome) ? Promise.resolve(outcome) : Promise.resolve(outcome);
    } catch (error) {
      if (anyAsync) {
        setMapFlag(validatingMapState, path, false);
      }
      return Promise.reject(error);
    }
  };

  const validateAll = (_trigger: ValidationTrigger = "submit"): Promise<boolean> => {
    if (disposed) {
      return Promise.resolve(false);
    }

    formAbortController?.abort();
    formAbortController = new AbortController();
    const signal = formAbortController.signal;
    const seq = ++formValidationSeq;

    for (const record of fieldRecords.values()) {
      cancelPendingDebounced(record);
      record.abortController?.abort();
      record.abortController = formAbortController;
      record.seq += 1;
    }

    const currentValues = valuesState();
    const formTask = runFormValidators(currentValues, signal);

    const registeredPaths = Array.from(fieldRecords.keys());
    const fieldTasks = registeredPaths.map((path) => {
      const record = fieldRecords.get(path)!;
      const val = getByPath(currentValues, path);
      const valTask = record.options.validate
        ? evaluateFieldValidators(record.options.validate, val, currentValues, signal, path)
        : { errors: [], warnings: [] };
      const warnTask = record.options.warn
        ? evaluateFieldValidators(
            record.options.warn as FieldValidatorFn<unknown, TInput>[],
            val,
            currentValues,
            signal,
            path,
          )
        : { errors: [], warnings: [] };
      return allMaybe([valTask, warnTask]) as
        | [ParsedFieldOutcome, ParsedFieldOutcome]
        | Promise<[ParsedFieldOutcome, ParsedFieldOutcome]>;
    });

    const allFieldTask = allMaybe(fieldTasks);
    const anyAsync = isPromLike(formTask) || isPromLike(allFieldTask);

    if (anyAsync) {
      formValidatingCountState((c) => c + 1);
    }

    const finishAll = ([formOutcome, fieldOutcomes]: [
      ParsedFormOutcome,
      Array<[ParsedFieldOutcome, ParsedFieldOutcome]>,
    ]): boolean => {
      if (anyAsync) {
        formValidatingCountState((c) => Math.max(0, c - 1));
      }
      if (disposed || signal.aborted || seq !== formValidationSeq) {
        return false;
      }

      formErrors.clear();
      for (const [k, v] of formOutcome.errors.entries()) {
        formErrors.set(k, v);
      }
      formWarnings.clear();
      for (const [k, v] of formOutcome.warnings.entries()) {
        formWarnings.set(k, v);
      }
      rootErrorState(formOutcome.rootError);

      if (formOutcome.hasCoercedOutput) {
        lastValidatedOutput = formOutcome.output as TOutput;
      } else {
        lastValidatedOutput = cloneValue(currentValues) as unknown as TOutput;
      }

      fieldErrors.clear();
      fieldWarnings.clear();

      const nextValidated: Record<string, boolean> = { ...validatedMapState() };
      markValuePathsValidated(currentValues, "", nextValidated);
      for (let i = 0; i < registeredPaths.length; i++) {
        const path = registeredPaths[i]!;
        const [valRes, warnRes] = fieldOutcomes[i]!;
        if (valRes.errors.length > 0) {
          fieldErrors.set(path, valRes.errors);
        }
        const combinedWarns = [...valRes.warnings, ...warnRes.warnings, ...warnRes.errors];
        if (combinedWarns.length > 0) {
          fieldWarnings.set(path, combinedWarns);
        }
        nextValidated[path] = true;
      }
      for (const errPath of formOutcome.errors.keys()) {
        nextValidated[errPath] = true;
      }
      validatedMapState(nextValidated);

      manualErrors.clear();
      syncErrorsState();
      syncWarningsState();

      return Object.keys(errorsMapState()).length === 0 && !rootErrorState();
    };

    const combined = allMaybe<ParsedFormOutcome | Array<[ParsedFieldOutcome, ParsedFieldOutcome]>>([
      formTask,
      allFieldTask,
    ]);
    try {
      const outcome = thenMaybe(combined, (res) =>
        finishAll(res as [ParsedFormOutcome, Array<[ParsedFieldOutcome, ParsedFieldOutcome]>]),
      );
      return isPromLike<boolean>(outcome) ? Promise.resolve(outcome) : Promise.resolve(outcome);
    } catch (error) {
      if (anyAsync) {
        formValidatingCountState((c) => Math.max(0, c - 1));
      }
      return Promise.reject(error);
    }
  };

  const getDebounceMs = (record: FieldInternalRecord<unknown, TInput> | undefined): number =>
    record?.options.debounceMs ?? options.debounceMs ?? 0;

  const scheduleTriggerValidation = (rawPath: string, trigger: ValidationTrigger): void => {
    const path = normalizePath(rawPath);
    const record = fieldRecords.get(path);

    if (trigger === "input" || trigger === "change") {
      if (manualErrors.delete(path)) {
        syncErrorsState();
      }
    }

    const hasErr = (errorsMapState()[path]?.length ?? 0) > 0;
    const isRevalidating = Boolean(validatedMapState()[path] || hasErr || submitCountState() > 0);
    const activeTriggers = normalizeTriggers(
      isRevalidating
        ? (record?.options.revalidateOn ?? options.revalidateOn)
        : (record?.options.validateOn ?? options.validateOn),
      isRevalidating ? DEFAULT_REVALIDATE_ON : DEFAULT_VALIDATE_ON,
    );

    const waitMs = getDebounceMs(record);

    if (!activeTriggers.has(trigger)) {
      if ((trigger === "input" || trigger === "change") && (record?.options.warn || options.warn)) {
        if (waitMs > 0 && record) {
          if (!record.debouncedWarnRun || record.debouncedMs !== waitMs) {
            record.debouncedWarnRun?.cancel();
            record.debouncedWarnRun = debounce(() => evaluateFieldWarningsOnly(path), waitMs);
            record.debouncedMs = waitMs;
          }
          record.debouncedWarnRun();
        } else {
          evaluateFieldWarningsOnly(path);
        }
      }
      return;
    }

    if (trigger === "blur" || waitMs <= 0 || !record) {
      cancelPendingDebounced(record);
      void validateField(path, trigger);
      return;
    }

    if (!record.debouncedRun || record.debouncedMs !== waitMs) {
      record.debouncedRun?.cancel();
      record.debouncedRun = debounce((t) => {
        void validateField(path, t);
      }, waitMs);
      record.debouncedMs = waitMs;
    }
    record.debouncedRun(trigger);
  };

  const setFieldValueInternal = (rawPath: string, nextValue: unknown, trigger: ValidationTrigger | null): void => {
    const path = normalizePath(rawPath);
    const prevAll = valuesState();
    const current = getByPath(prevAll, path);
    const resolved = isFn(nextValue) ? nextValue(current) : nextValue;
    if (!Object.is(current, resolved)) {
      valuesState(setByPath(prevAll, path, resolved));
    }
    if (trigger) {
      scheduleTriggerValidation(path, trigger);
    }
  };

  const getValue = <P extends FieldPath<TInput> & string>(path: P): FieldPathValue<TInput, P> =>
    getByPath(valuesState(), path) as FieldPathValue<TInput, P>;

  const setValue = <P extends FieldPath<TInput> & string>(
    path: P,
    next: FieldPathValue<TInput, P> | ((prev: FieldPathValue<TInput, P>) => FieldPathValue<TInput, P>),
  ): void => {
    setFieldValueInternal(path, next, "change");
  };

  const setValues = (next: TInput | ((prev: TInput) => TInput)): void => {
    const resolved = isFn(next) ? next(valuesState()) : next;
    valuesState(cloneValue(resolved));
  };

  const setError = (rawPath: string, message: string | string[] | undefined): void => {
    const path = normalizePath(rawPath);
    const msgs = toMessages(message);
    if (!path) {
      rootErrorState(msgs[0]);
      return;
    }
    if (msgs.length > 0) {
      manualErrors.set(path, msgs);
    } else {
      manualErrors.delete(path);
    }
    syncErrorsState();
  };

  const setWarning = (rawPath: string, message: string | string[] | undefined): void => {
    const path = normalizePath(rawPath);
    if (!path) {
      return;
    }
    const msgs = toMessages(message);
    if (msgs.length > 0) {
      manualWarnings.set(path, msgs);
    } else {
      manualWarnings.delete(path);
    }
    syncWarningsState();
  };

  const clearErrors = (rawPath?: string): void => {
    if (isUndef(rawPath)) {
      formErrors.clear();
      fieldErrors.clear();
      manualErrors.clear();
      rootErrorState(undefined);
      validatedMapState({});
      syncErrorsState();
      return;
    }
    const path = normalizePath(rawPath);
    if (!path) {
      rootErrorState(undefined);
      return;
    }
    formErrors.delete(path);
    fieldErrors.delete(path);
    manualErrors.delete(path);
    setMapFlag(validatedMapState, path, false);
    syncErrorsState();
  };

  const clearWarnings = (rawPath?: string): void => {
    if (isUndef(rawPath)) {
      formWarnings.clear();
      fieldWarnings.clear();
      manualWarnings.clear();
      syncWarningsState();
      return;
    }
    const path = normalizePath(rawPath);
    formWarnings.delete(path);
    fieldWarnings.delete(path);
    manualWarnings.delete(path);
    syncWarningsState();
  };

  const setTouched = (rawPath: string, touched = true): void => {
    setMapFlag(touchedMapState, normalizePath(rawPath), touched);
  };

  const setShowValidState = (show: boolean): void => {
    showValidStateState(show);
  };

  const focusFieldByPath = (path: string): boolean => {
    if (server) {
      return false;
    }
    const record = fieldRecords.get(path);
    if (!record) {
      return false;
    }
    for (const el of record.elements) {
      if (focusFieldElement(el)) {
        return true;
      }
    }
    return false;
  };

  const focusFirstError = (): boolean => {
    if (server) {
      return false;
    }
    const errMap = errorsMapState();
    const errorPaths = Object.keys(errMap).filter((p) => (errMap[p]?.length ?? 0) > 0);
    if (errorPaths.length === 0) {
      return false;
    }

    // Prefer DOM document order when multiple invalid elements are mounted
    const candidates: Array<{ path: string; el: HTMLElement }> = [];
    for (const path of errorPaths) {
      const record = fieldRecords.get(path);
      if (!record) {
        continue;
      }
      for (const el of record.elements) {
        if (el.isConnected) {
          candidates.push({ path, el });
          break;
        }
      }
    }

    if (candidates.length > 1) {
      candidates.sort((a, b) => {
        const pos = a.el.compareDocumentPosition(b.el);
        if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
        if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
        return 0;
      });
    }

    for (const { el } of candidates) {
      if (focusFieldElement(el)) {
        return true;
      }
    }

    for (const path of errorPaths) {
      if (focusFieldByPath(path)) {
        return true;
      }
    }
    return false;
  };

  const registerFieldElement = (record: FieldInternalRecord<unknown, TInput>, el: HTMLElement | null): void => {
    if (el) {
      record.elements.add(el);
      record.ref(el);
    }
  };

  const createFieldRefWithSync = <E extends HTMLElement>(
    getRecord: () => FieldInternalRecord<unknown, TInput>,
    syncDom?: (el: E) => (() => void) | undefined,
  ): Ref<E> => {
    const localRef = createRef<E>();
    let currentEl: E | null = null;
    let currentRecord: FieldInternalRecord<unknown, TInput> | null = null;
    let cleanupSync: (() => void) | undefined;

    const unwatch = localRef.watch((rawEl) => {
      const el = rawEl as E | null;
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
        if (!server && syncDom) {
          cleanupSync = syncDom(el);
        }
      } else {
        currentRecord = null;
      }
    });

    unmountCleanups.add(() => {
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

  const getOrCreateRecord = (
    rawPath: string,
    fieldOpts?: FieldOptions<unknown, TInput>,
  ): FieldInternalRecord<unknown, TInput> => {
    const path = normalizePath(rawPath);
    let record = fieldRecords.get(path);
    if (!record) {
      record = {
        path,
        options: fieldOpts ? { ...fieldOpts } : {},
        showValidOverride: createInternalValue<boolean | undefined>(fieldOpts?.showValidState),
        ref: createRef<HTMLElement>(),
        elements: new Set(),
        seq: 0,
        abortController: null,
        debouncedRun: null,
        debouncedWarnRun: null,
        debouncedMs: 0,
        handle: null,
      };
      fieldRecords.set(path, record);
    } else if (fieldOpts) {
      record.options = { ...record.options, ...fieldOpts };
      if ("showValidState" in fieldOpts) {
        record.showValidOverride(fieldOpts.showValidState);
      }
    }

    if (fieldOpts && "defaultValue" in fieldOpts && !isUndef(fieldOpts.defaultValue)) {
      const curVal = getByPath(valuesState(), path);
      if (isUndef(curVal)) {
        valuesState(setByPath(valuesState(), path, cloneValue(fieldOpts.defaultValue)));
        if (isUndef(getByPath(initialValuesState(), path))) {
          initialValuesState(setByPath(initialValuesState(), path, cloneValue(fieldOpts.defaultValue)));
        }
      }
    }

    return record;
  };

  const buildFieldHandleForSource = <TVal>(
    nameProp: ReactiveValue<string>,
    getPath: () => string,
    getRecord: () => FieldInternalRecord<unknown, TInput>,
    fieldOpts?: FieldOptions<TVal, TInput>,
  ): FieldHandle<TVal, TInput> => {
    const isDynamic = isValue(nameProp);
    const initialRecord = getRecord();
    const recordParents = isDynamic ? [nameProp] : [];

    const value = isDynamic
      ? mergeValues(() => getByPath(valuesState(), getPath()) as TVal, { parents: [valuesState, nameProp] })
      : valuesState.as((v) => getByPath(v, getPath()) as TVal);
    const initialValue = isDynamic
      ? mergeValues(() => getByPath(initialValuesState(), getPath()) as TVal, {
          parents: [initialValuesState, nameProp],
        })
      : initialValuesState.as((v) => getByPath(v, getPath()) as TVal);
    const stringValue = value.as((v) => (isNullish(v) ? "" : String(v)));
    const fieldErrs = isDynamic
      ? mergeValues(() => errorsMapState()[getPath()] ?? [], { parents: [errorsMapState, nameProp] })
      : errorsMapState.as((map) => map[getPath()] ?? []);
    const fieldError = fieldErrs.as((list) => list[0]);
    const fieldWarns = isDynamic
      ? mergeValues(() => warningsMapState()[getPath()] ?? [], { parents: [warningsMapState, nameProp] })
      : warningsMapState.as((map) => map[getPath()] ?? []);
    const fieldWarning = fieldWarns.as((list) => list[0]);
    const isFieldValidated = isDynamic
      ? mergeValues(() => Boolean(validatedMapState()[getPath()]), { parents: [validatedMapState, nameProp] })
      : validatedMapState.as((map) => Boolean(map[getPath()]));
    const effectiveShowValid = mergeValues(
      () => fieldOpts?.showValidState ?? getRecord().showValidOverride() ?? showValidStateState(),
      { parents: [initialRecord.showValidOverride, showValidStateState, ...recordParents] },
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
      ? mergeValues(() => Boolean(touchedMapState()[getPath()]), { parents: [touchedMapState, nameProp] })
      : touchedMapState.as((map) => Boolean(map[getPath()]));
    const isDirtyField = mergeValues(() => !deepEqual(value(), initialValue()), {
      parents: [value, initialValue],
    });
    const isValidatingField = isDynamic
      ? mergeValues(() => Boolean(validatingMapState()[getPath()]), { parents: [validatingMapState, nameProp] })
      : validatingMapState.as((map) => Boolean(map[getPath()]));

    const ariaInvalid = validationState.as((s): "true" | undefined => (s === "invalid" ? "true" : undefined));
    const dataInvalid = validationState.as((s): "" | undefined => (s === "invalid" ? "" : undefined));
    const dataValid = validationState.as((s): "" | undefined => (s === "valid" ? "" : undefined));

    const handleBlur = (): void => {
      const p = getPath();
      setTouched(p, true);
      scheduleTriggerValidation(p, "blur");
    };

    const notifyInput = (): void => {
      scheduleTriggerValidation(getPath(), "input");
    };

    const notifyChange = (): void => {
      scheduleTriggerValidation(getPath(), "change");
    };

    const syncTextValueDom = (el: HTMLInputElement | HTMLTextAreaElement) =>
      stringValue.bind((str) => {
        if (el.value !== str) {
          el.value = str;
        }
      });

    const syncSelectValueDom = (el: HTMLSelectElement) => {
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

    const handle: FieldHandle<TVal, TInput> = {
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

      setValue: (next) => setFieldValueInternal(getPath(), next, "change"),
      setError: (msg) => setError(getPath(), msg),
      setWarning: (msg) => setWarning(getPath(), msg),
      setTouched: (touched = true) => setTouched(getPath(), touched),
      clearErrors: () => clearErrors(getPath()),
      clearWarnings: () => clearWarnings(getPath()),
      validate: (trigger = "change") => validateField(getPath(), trigger),
      reset: (nextValue) => {
        const p = getPath();
        const rec = getRecord();
        cancelPendingDebounced(rec);
        rec.abortController?.abort();
        if (!isUndef(nextValue)) {
          initialValuesState(setByPath(initialValuesState(), p, cloneValue(nextValue)));
        }
        const initVal = getByPath(initialValuesState(), p);
        valuesState(setByPath(valuesState(), p, cloneValue(initVal)));
        setTouched(p, false);
        clearErrors(p);
        clearWarnings(p);
      },
      focus: () => focusFieldByPath(getPath()),
      handleBlur,
      registerElement: (el) => registerFieldElement(getRecord(), el),
      createElementRef: <E extends HTMLElement = HTMLElement>() => createFieldRefWithSync<E>(getRecord),
      notifyInput,
      notifyChange,

      inputProps: (): NativeInputProps => ({
        name: nameProp,
        value: stringValue,
        ariaInvalid,
        dataInvalid,
        dataValid,
        ref: createFieldRefWithSync<HTMLInputElement>(getRecord, syncTextValueDom),
        oninput: (e) => {
          const target = e.target as HTMLInputElement | null;
          if (target) {
            setFieldValueInternal(getPath(), target.value as TVal, "input");
          }
        },
        onchange: (e) => {
          const target = e.target as HTMLInputElement | null;
          if (target) {
            setFieldValueInternal(getPath(), target.value as TVal, "change");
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
        ref: createFieldRefWithSync<HTMLTextAreaElement>(getRecord, syncTextValueDom),
        oninput: (e) => {
          const target = e.target as HTMLTextAreaElement | null;
          if (target) {
            setFieldValueInternal(getPath(), target.value as TVal, "input");
          }
        },
        onchange: (e) => {
          const target = e.target as HTMLTextAreaElement | null;
          if (target) {
            setFieldValueInternal(getPath(), target.value as TVal, "change");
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
        ref: createFieldRefWithSync<HTMLSelectElement>(getRecord, syncSelectValueDom),
        onchange: (e) => {
          const target = e.target as HTMLSelectElement | null;
          if (target) {
            setFieldValueInternal(getPath(), target.value as TVal, "change");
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
          ref: createFieldRefWithSync<HTMLInputElement>(getRecord, (el) =>
            checked.bind((isChecked) => {
              if (el.checked !== isChecked) {
                el.checked = isChecked;
              }
            }),
          ),
          onchange: (e) => {
            const target = e.target as HTMLInputElement | null;
            if (target) {
              setFieldValueInternal(getPath(), Boolean(target.checked) as TVal, "change");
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
          ref: createFieldRefWithSync<HTMLInputElement>(getRecord, (el) =>
            checked.bind((isChecked) => {
              if (el.checked !== isChecked) {
                el.checked = isChecked;
              }
            }),
          ),
          onchange: (e) => {
            const target = e.target as HTMLInputElement | null;
            if (target?.checked) {
              setFieldValueInternal(getPath(), radioValue as TVal, "change");
            }
          },
          onblur: () => handleBlur(),
        };
      },

      bindProps: <E extends HTMLElement = HTMLElement>(): GenericBindProps<TVal, E> => ({
        name: nameProp,
        value,
        onChange: (next) => setFieldValueInternal(getPath(), next, "change"),
        validationState,
        errorMessage: fieldError,
        ariaInvalid,
        dataInvalid,
        dataValid,
        ref: createFieldRefWithSync<E>(getRecord),
        onblur: () => handleBlur(),
      }),
    };

    return handle;
  };

  const buildFieldHandle = <P extends FieldPath<TInput> & string>(
    path: P,
    record: FieldInternalRecord<unknown, TInput>,
  ): FieldHandle<FieldPathValue<TInput, P>, TInput> =>
    buildFieldHandleForSource<FieldPathValue<TInput, P>>(
      path,
      () => path,
      () => record,
    );

  const field = <P extends FieldPath<TInput> & string>(
    path: P,
    fieldOptions?: FieldOptions<FieldPathValue<TInput, P>, TInput>,
  ): FieldHandle<FieldPathValue<TInput, P>, TInput> => {
    const normalized = normalizePath(path) as P;
    const record = getOrCreateRecord(normalized, fieldOptions as FieldOptions<unknown, TInput> | undefined);
    const isFirstMount = !record.handle;
    if (!record.handle) {
      record.handle = buildFieldHandle(normalized, record) as FieldHandle<unknown, TInput>;
    }

    const mountTriggers = normalizeTriggers(record.options.validateOn ?? options.validateOn, DEFAULT_VALIDATE_ON);
    if ((isFirstMount || fieldOptions) && mountTriggers.has("mount")) {
      void validateField(normalized, "mount");
    }

    return record.handle as FieldHandle<FieldPathValue<TInput, P>, TInput>;
  };

  const reconcileTracker = <TItem>(path: string, currentItems: TItem[]): ArrayTracker<TItem> => {
    let tracker = arrayTrackers.get(path) as ArrayTracker<TItem> | undefined;
    if (!tracker) {
      tracker = { entries: [], nextId: 1 };
      arrayTrackers.set(path, tracker as ArrayTracker<unknown>);
    }

    if (tracker.entries.length === currentItems.length) {
      tracker.entries = tracker.entries.map((entry, idx) => ({
        key: entry.key,
        item: currentItems[idx]!,
      }));
    } else if (currentItems.length < tracker.entries.length) {
      tracker.entries = currentItems.map((item, idx) => ({
        key: tracker!.entries[idx]?.key ?? `${path}:${tracker!.nextId++}`,
        item,
      }));
    } else {
      tracker.entries = currentItems.map((item, idx) =>
        idx < tracker!.entries.length
          ? { key: tracker!.entries[idx]!.key, item }
          : { key: `${path}:${tracker!.nextId++}`, item },
      );
    }

    return tracker;
  };

  const remapFieldStatesForArray = (path: string, mapIndex: (oldIdx: number) => number | null): void => {
    remapMessageMap(formErrors, path, mapIndex);
    remapMessageMap(fieldErrors, path, mapIndex);
    remapMessageMap(manualErrors, path, mapIndex);
    remapMessageMap(formWarnings, path, mapIndex);
    remapMessageMap(fieldWarnings, path, mapIndex);
    remapMessageMap(manualWarnings, path, mapIndex);
    remapBooleanState(touchedMapState, path, mapIndex);
    remapBooleanState(validatedMapState, path, mapIndex);

    const snapshot = Array.from(fieldRecords.entries());
    for (const [key] of snapshot) {
      if (key.startsWith(`${path}.`)) {
        fieldRecords.delete(key);
      }
    }
    for (const [key, rec] of snapshot) {
      if (!key.startsWith(`${path}.`)) {
        continue;
      }
      const remapped = remapPathPrefix(key, path, mapIndex);
      if (remapped !== null) {
        rec.path = remapped;
        rec.handle = null;
        fieldRecords.set(remapped, rec);
      } else {
        cancelPendingDebounced(rec);
        rec.abortController?.abort();
      }
    }

    syncErrorsState();
    syncWarningsState();
  };

  const array = <P extends ArrayFieldPath<TInput> & string>(
    rawPath: P,
  ): FieldArrayHandle<ArrayElement<FieldPathValue<TInput, P>>, TInput> => {
    type Item = ArrayElement<FieldPathValue<TInput, P>>;
    const path = normalizePath(rawPath);

    const readArray = (root: TInput): Item[] => {
      const val = getByPath(root, path);
      return isArr(val) ? (val as Item[]) : [];
    };

    const items = valuesState.as((root) => readArray(root));
    const length = items.as((list) => list.length);
    const entries = items.as((list): FieldArrayEntry<Item>[] => {
      const tracker = reconcileTracker<Item>(path, list);
      return tracker.entries.map((entry, index) => ({
        key: entry.key,
        index,
        value: entry.item,
      }));
    });

    const arrErrs = errorsMapState.as((map) => map[path] ?? []);
    const arrError = arrErrs.as((list) => list[0]);
    const arrWarns = warningsMapState.as((map) => map[path] ?? []);
    const arrWarning = arrWarns.as((list) => list[0]);
    const isArrValidated = validatedMapState.as((map) => Boolean(map[path]));
    const arrValidationState = mergeValues<ValidationState | undefined>(
      () => {
        if (arrErrs().length > 0) return "invalid";
        if (isArrValidated() && showValidStateState()) return "valid";
        return undefined;
      },
      { parents: [arrErrs, isArrValidated, showValidStateState] },
    );

    const commitArrayMutation = (
      nextItems: Item[],
      nextTracked: TrackedArrayEntry<Item>[],
      mapIndex: (oldIdx: number) => number | null,
    ): void => {
      const tracker = reconcileTracker<Item>(path, readArray(valuesState()));
      tracker.entries = nextTracked;
      remapFieldStatesForArray(path, mapIndex);
      valuesState(setByPath(valuesState(), path, nextItems));
      scheduleTriggerValidation(path, "change");
    };

    const arrayField: FieldArrayHandle<Item, TInput>["field"] = (index, subPath, fieldOpts) => {
      if (!isValue<number>(index)) {
        return field(
          `${path}.${index}.${subPath}` as FieldPath<TInput> & string,
          fieldOpts as FieldOptions<FieldPathValue<TInput, FieldPath<TInput> & string>, TInput> | undefined,
        ) as unknown as FieldHandle<FieldPathValue<Item, typeof subPath>, TInput>;
      }

      const dynamicName = index.as((idx) => `${path}.${idx}.${subPath}`);
      const dynamicOpts = fieldOpts as FieldOptions<unknown, TInput> | undefined;
      const getDynamicRecord = () => getOrCreateRecord(dynamicName(), dynamicOpts);

      const initialRec = getDynamicRecord();
      const mountTriggers = normalizeTriggers(initialRec.options.validateOn ?? options.validateOn, DEFAULT_VALIDATE_ON);
      if (mountTriggers.has("mount")) {
        void validateField(dynamicName(), "mount");
      }

      return buildFieldHandleForSource(
        dynamicName,
        () => dynamicName(),
        getDynamicRecord,
        dynamicOpts,
      ) as unknown as FieldHandle<FieldPathValue<Item, typeof subPath>, TInput>;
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
        const current = readArray(valuesState());
        const tracker = reconcileTracker<Item>(path, current);
        const cloned = cloneValue(item);
        const nextItems = [...current, cloned];
        const nextTracked = [...tracker.entries, { key: `${path}:${tracker.nextId++}`, item: cloned }];
        commitArrayMutation(nextItems, nextTracked, (i) => i);
      },

      prepend: (item) => {
        const current = readArray(valuesState());
        const tracker = reconcileTracker<Item>(path, current);
        const cloned = cloneValue(item);
        const nextItems = [cloned, ...current];
        const nextTracked = [{ key: `${path}:${tracker.nextId++}`, item: cloned }, ...tracker.entries];
        commitArrayMutation(nextItems, nextTracked, (i) => i + 1);
      },

      insert: (index, item) => {
        const current = readArray(valuesState());
        const tracker = reconcileTracker<Item>(path, current);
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
        const current = readArray(valuesState());
        if (index < 0 || index >= current.length) {
          return;
        }
        const tracker = reconcileTracker<Item>(path, current);
        const nextItems = current.filter((_, i) => i !== index);
        const nextTracked = tracker.entries.filter((_, i) => i !== index);
        commitArrayMutation(nextItems, nextTracked, (i) => (i === index ? null : i > index ? i - 1 : i));
      },

      swap: (indexA, indexB) => {
        const current = readArray(valuesState());
        if (indexA === indexB || indexA < 0 || indexB < 0 || indexA >= current.length || indexB >= current.length) {
          return;
        }
        const tracker = reconcileTracker<Item>(path, current);
        const nextItems = [...current];
        const nextTracked = [...tracker.entries];
        [nextItems[indexA], nextItems[indexB]] = [nextItems[indexB]!, nextItems[indexA]!];
        [nextTracked[indexA], nextTracked[indexB]] = [nextTracked[indexB]!, nextTracked[indexA]!];
        commitArrayMutation(nextItems, nextTracked, (i) => (i === indexA ? indexB : i === indexB ? indexA : i));
      },

      move: (from, to) => {
        const current = readArray(valuesState());
        if (from === to || from < 0 || to < 0 || from >= current.length || to >= current.length) {
          return;
        }
        const tracker = reconcileTracker<Item>(path, current);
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
        const tracker = reconcileTracker<Item>(path, readArray(valuesState()));
        const nextTracked = cloned.map((item) => ({ key: `${path}:${tracker.nextId++}`, item }));
        commitArrayMutation(cloned, nextTracked, () => null);
      },

      clear: () => {
        const tracker = reconcileTracker<Item>(path, readArray(valuesState()));
        tracker.entries = [];
        remapFieldStatesForArray(path, () => null);
        valuesState(setByPath(valuesState(), path, []));
        scheduleTriggerValidation(path, "change");
      },

      field: arrayField,
    };
  };

  const runSubmitWithCallbacks = (
    onValid?: (values: TOutput, form: FormInstance<TInput, TOutput>) => void | Promise<void>,
    onInvalid?: (errors: Readonly<Record<string, string[]>>, form: FormInstance<TInput, TOutput>) => void,
    event?: Event,
  ): Promise<TOutput | undefined> => {
    if (event && isFn(event.preventDefault)) {
      event.preventDefault();
    }
    if (disposed) {
      return Promise.resolve(undefined);
    }

    submitCountState((c) => c + 1);
    isSubmittingState(true);

    let validationTask: Promise<boolean>;
    try {
      validationTask = validateAll("submit");
    } catch (err) {
      isSubmittingState(false);
      throw err;
    }

    const validHandler = onValid ?? options.onSubmit;
    const invalidHandler = onInvalid ?? options.onError;

    const finalize = (valid: boolean): TOutput | undefined | Promise<TOutput | undefined> => {
      if (disposed) {
        isSubmittingState(false);
        return undefined;
      }

      if (!valid) {
        isSubmittingState(false);
        if (options.focusOnError ?? true) {
          focusFirstError();
        }
        invalidHandler?.(errorsMapState(), formInstance);
        return undefined;
      }

      const output = (lastValidatedOutput ?? cloneValue(valuesState())) as TOutput;
      if (!validHandler) {
        isSubmittingState(false);
        return output;
      }

      try {
        const submitRes = validHandler(output, formInstance);
        if (isPromLike(submitRes)) {
          return submitRes.then(
            () => {
              isSubmittingState(false);
              return output;
            },
            (err) => {
              isSubmittingState(false);
              throw err;
            },
          );
        }
        isSubmittingState(false);
        return output;
      } catch (err) {
        isSubmittingState(false);
        throw err;
      }
    };

    return validationTask.then(finalize, (err) => {
      isSubmittingState(false);
      throw err;
    });
  };

  const reset = (nextInitialValues?: TInput): void => {
    formAbortController?.abort();
    formAbortController = null;
    formValidationSeq += 1;

    for (const record of fieldRecords.values()) {
      cancelPendingDebounced(record);
      record.abortController?.abort();
      record.abortController = null;
      record.seq += 1;
    }

    if (!isUndef(nextInitialValues)) {
      initialValuesState(cloneValue(nextInitialValues));
    }
    valuesState(cloneValue(initialValuesState()));
    formErrors.clear();
    fieldErrors.clear();
    manualErrors.clear();
    formWarnings.clear();
    fieldWarnings.clear();
    manualWarnings.clear();
    rootErrorState(undefined);
    touchedMapState({});
    validatedMapState({});
    validatingMapState({});
    formValidatingCountState(0);
    submitCountState(0);
    isSubmittingState(false);
    arrayTrackers.clear();
    syncErrorsState();
    syncWarningsState();
  };

  const formProps = (): FormElementProps => ({
    noValidate: true,
    onsubmit: (e) => {
      void runSubmitWithCallbacks(undefined, undefined, e);
    },
    onreset: (e) => {
      if (isFn(e.preventDefault)) {
        e.preventDefault();
      }
      reset();
    },
  });

  const destroy = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    formAbortController?.abort();
    formAbortController = null;
    for (const record of fieldRecords.values()) {
      cancelPendingDebounced(record);
      record.abortController?.abort();
      record.abortController = null;
    }
    for (const cleanup of unmountCleanups) {
      cleanup();
    }
    unmountCleanups.clear();
    fieldRecords.clear();
    arrayTrackers.clear();
  };

  if (getComponentScope()) {
    onUnmounted(() => destroy());
  }

  const formInstance: FormInstance<TInput, TOutput> = {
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

    field,
    array,
    getValue,
    setValue,
    setValues,
    setError,
    setWarning,
    clearErrors,
    clearWarnings,
    setTouched,
    setShowValidState,

    validate: (trigger = "submit") => validateAll(trigger),
    validateField,
    submit: (event) => runSubmitWithCallbacks(undefined, undefined, event),
    handleSubmit: (onValid, onInvalid) => (event) => runSubmitWithCallbacks(onValid, onInvalid, event),
    reset,
    focusFirstError,
    formProps,
    destroy,
  };

  return formInstance;
};
