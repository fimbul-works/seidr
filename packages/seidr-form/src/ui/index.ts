import {
  composeRefs,
  type DerivedValue,
  isRef,
  isServer,
  mergeValues,
  type Ref,
  type RefTarget,
} from "@fimbul-works/seidr";
import { INTERNAL } from "../constants.js";
import { createFieldElementRef } from "../internal/index.js";
import { setValue } from "../methods/index.js";
import type { FieldHandle, FieldPath, InternalFieldStore, ValidationState } from "../types.js";

/** Control binding modes matching `@fimbul-works/seidr-ui` component families. */
export type FormControlBindMode = "value" | "checked" | "number" | "file" | "control";

/** User-supplied `rootProps` accepted for ref and event composition. */
export interface CompositeRootPropsInput<E extends HTMLElement = HTMLDivElement> {
  ref?: RefTarget<E> | undefined;
  onfocusout?: ((event: FocusEvent) => void) | undefined;
}

/** Reactive `rootProps` spread onto a Seidr UI root element. */
export interface CompositeRootProps<E extends HTMLElement = HTMLDivElement> {
  readonly ref: Ref<E>;
}

/** Shared options for `bindFormControl`. */
export interface BindFormControlOptions<
  TMode extends FormControlBindMode = FormControlBindMode,
  E extends HTMLElement = HTMLDivElement,
> {
  mode?: TMode | undefined;
  showValidState?: boolean | undefined;
  rootProps?: CompositeRootPropsInput<E> | undefined;
}

/** Shared validation and root bindings returned for all `@fimbul-works/seidr-ui` controls. */
export interface SeidrFormControlBind<E extends HTMLElement = HTMLDivElement> {
  readonly name: string;
  readonly validationState: DerivedValue<ValidationState | undefined>;
  readonly errorMessage: DerivedValue<string | undefined>;
  readonly rootProps: CompositeRootProps<E>;
}

/** Bindings for value-based Seidr UI controls (`TextField`, `Select`, `RadioGroup`, `Slider`, etc.). */
export interface SeidrValueBind<TValue, E extends HTMLElement = HTMLDivElement> extends SeidrFormControlBind<E> {
  readonly value: DerivedValue<TValue>;
  readonly onChange: (value: TValue) => void;
}

/** Bindings for boolean checked Seidr UI controls (`Checkbox`, `Switch`). */
export interface SeidrCheckedBind<E extends HTMLElement = HTMLDivElement> extends SeidrFormControlBind<E> {
  readonly checked: DerivedValue<boolean>;
  readonly onChange: (checked: boolean) => void;
}

/** Bindings for `@fimbul-works/seidr-ui`'s `NumberField`. */
export interface SeidrNumberBind<E extends HTMLElement = HTMLDivElement> extends SeidrFormControlBind<E> {
  readonly rawValue: DerivedValue<number | undefined>;
  readonly onRawValueChange: (value: number) => void;
}

/** Minimal `FileDetails` shape matching `@fimbul-works/seidr-ui`'s `FileField`. */
export interface SeidrFileChangeDetails {
  acceptedFiles: File[];
}

/** Bindings for `@fimbul-works/seidr-ui`'s `FileField`. */
export interface SeidrFileBind<E extends HTMLElement = HTMLDivElement> extends SeidrFormControlBind<E> {
  readonly onFileChange: (details: SeidrFileChangeDetails) => void;
}

/** Binds a field to value-based Seidr UI controls (`TextField`, `Select`, `RadioGroup`, `Slider`, etc.). */
export function bindFormControl<TValue, E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<TValue>,
  options?: BindFormControlOptions<"value", E>,
): SeidrValueBind<TValue, E>;
/** Binds a boolean field to `Checkbox` or `Switch`. */
export function bindFormControl<E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<boolean>,
  options: BindFormControlOptions<"checked", E>,
): SeidrCheckedBind<E>;
/** Binds a numeric field to `NumberField`. */
export function bindFormControl<TValue extends number | undefined, E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<TValue>,
  options: BindFormControlOptions<"number", E>,
): SeidrNumberBind<E>;
/** Binds a `File[]` field to `FileField`. */
export function bindFormControl<TValue extends File[], E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<TValue>,
  options: BindFormControlOptions<"file", E>,
): SeidrFileBind<E>;
/** Binds generic validation and composite focus tracking to `FormControl`. */
export function bindFormControl<TValue, E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<TValue>,
  options: BindFormControlOptions<"control", E>,
): SeidrFormControlBind<E>;

/**
 * Unified Seidr UI adapter translating a `FieldHandle` into spreadable props for
 * `@fimbul-works/seidr-ui` controls, including `validationState`, `errorMessage`,
 * and composite `focusout` boundary tracking.
 *
 * @template TValue
 * @template {HTMLElement} [E=HTMLDivElement]
 * @param {FieldHandle<TValue>} field - Form field handle
 * @param {BindFormControlOptions<FormControlBindMode, E>} [options] - Optional mode and root options
 * @returns {SeidrFormControlBind<E>} Spreadable Seidr UI control props
 */
export function bindFormControl<TValue, E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<TValue>,
  options?: BindFormControlOptions<FormControlBindMode, E>,
): SeidrValueBind<TValue, E> | SeidrCheckedBind<E> | SeidrNumberBind<E> | SeidrFileBind<E> | SeidrFormControlBind<E> {
  const server = isServer();
  const fieldStore = field[INTERNAL];
  const form = fieldStore.form;
  const showValidState = options?.showValidState ?? true;

  const internalRef = createFieldElementRef<E>(fieldStore as InternalFieldStore<unknown>);
  const userRootProps = options?.rootProps;
  const ref = isRef<E>(userRootProps?.ref) ? composeRefs<E>(internalRef, userRootProps.ref) : internalRef;

  if (!server) {
    let attached: E | null = null;
    const handleFocusOut = (event: FocusEvent): void => {
      const root = internalRef();
      const next = event.relatedTarget as Node | null;
      if (!root || !next || !root.contains(next)) {
        field.props.onblur(event);
      }
      userRootProps?.onfocusout?.(event);
    };

    internalRef.watch((rawEl) => {
      const nextEl = rawEl as E | null;
      if (attached && attached !== nextEl) {
        attached.removeEventListener("focusout", handleFocusOut as EventListener);
      }
      attached = nextEl;
      if (nextEl) {
        nextEl.addEventListener("focusout", handleFocusOut as EventListener);
      }
    });
  }

  const validationState = mergeValues<ValidationState | undefined>(
    () => {
      const fs = field.state();
      if (fs.errors.length > 0) {
        return "invalid";
      }
      const formState = form.state();
      if (!formState.isValidating && (fs.isTouched || formState.isSubmitted) && showValidState) {
        return "valid";
      }
      return undefined;
    },
    { parents: [field.state, form.state] },
  );

  const errorMessage = field.state.as((s) => s.errors[0]);
  const base: SeidrFormControlBind<E> = {
    get name() {
      return field.props.name;
    },
    validationState,
    errorMessage,
    rootProps: { ref },
  };

  const commitValue = (nextVal: unknown): void => {
    setValue(form, field.path as FieldPath<Record<string, unknown>>, nextVal);
  };

  switch (options?.mode) {
    case "control":
      return base;
    case "checked":
      return {
        ...base,
        checked: field.state.as((s) => Boolean(s.value)),
        onChange: (checked: boolean) => commitValue(checked),
      };
    case "number":
      return {
        ...base,
        rawValue: field.state.as((s) => s.value as unknown as number | undefined),
        onRawValueChange: (val: number) => commitValue(val),
      };
    case "file":
      return {
        ...base,
        onFileChange: (details: SeidrFileChangeDetails) => commitValue(details.acceptedFiles),
      };
    default:
      return {
        ...base,
        value: field.state.as((s) => s.value),
        onChange: (val: TValue) => commitValue(val),
      };
  }
}
