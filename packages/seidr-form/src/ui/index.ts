import { composeRefs, type DerivedValue, isClient, isRef, type Ref, type RefTarget } from "@fimbul-works/seidr";
import type { FieldHandle, ValidationState } from "../types.js";

/** User-supplied `rootProps` accepted by composite UI bindings for ref and event composition. */
export interface CompositeRootPropsInput<E extends HTMLElement = HTMLDivElement> {
  ref?: RefTarget<E> | undefined;
  onfocusout?: ((event: FocusEvent) => void) | undefined;
  oninput?: ((event: Event) => void) | undefined;
}

/** Reactive `rootProps` spread onto a Seidr UI root element for focus-out tracking and focus-on-error. */
export interface CompositeRootProps<E extends HTMLElement = HTMLDivElement> {
  ref: Ref<E>;
  oninput?: ((event: Event) => void) | undefined;
}

/** Optional per-binding overrides for Seidr UI adapters. */
export interface UiBindingOptions<E extends HTMLElement = HTMLDivElement> {
  rootProps?: CompositeRootPropsInput<E> | undefined;
}

/** Prop bag spreadable onto value-based Seidr UI controls (`TextField`, `Select`, `RadioGroup`, `Slider`, etc.). */
export interface SeidrFieldBind<TValue, E extends HTMLElement = HTMLDivElement> {
  name: string;
  value: DerivedValue<TValue>;
  onChange: (value: TValue) => void;
  validationState: DerivedValue<ValidationState | undefined>;
  errorMessage: DerivedValue<string | undefined>;
  rootProps: CompositeRootProps<E>;
}

/** Prop bag spreadable onto checked-based Seidr UI controls (`Checkbox`, `Switch`). */
export interface SeidrCheckedBind<E extends HTMLElement = HTMLDivElement> {
  name: string;
  checked: DerivedValue<boolean>;
  onChange: (checked: boolean) => void;
  validationState: DerivedValue<ValidationState | undefined>;
  errorMessage: DerivedValue<string | undefined>;
  rootProps: CompositeRootProps<E>;
}

/** Prop bag spreadable onto `NumberField`. */
export interface SeidrNumberFieldBind<E extends HTMLElement = HTMLDivElement> {
  name: string;
  rawValue: DerivedValue<number | undefined>;
  onRawValueChange: (value: number) => void;
  validationState: DerivedValue<ValidationState | undefined>;
  errorMessage: DerivedValue<string | undefined>;
  rootProps: CompositeRootProps<E>;
}

/** Minimal `FileDetails` payload shape matching `@fimbul-works/seidr-ui`'s `FileField`. */
export interface SeidrFileChangeDetails {
  acceptedFiles: File[];
}

/** Prop bag spreadable onto `FileField`. */
export interface SeidrFileFieldBind<E extends HTMLElement = HTMLDivElement> {
  name: string;
  onFileChange: (details: SeidrFileChangeDetails) => void;
  validationState: DerivedValue<ValidationState | undefined>;
  errorMessage: DerivedValue<string | undefined>;
  rootProps: CompositeRootProps<E>;
}

/** Generic prop bag spreadable onto custom `FormControl`-based components. */
export interface SeidrFormControlBind<E extends HTMLElement = HTMLDivElement> {
  name: string;
  validationState: DerivedValue<ValidationState | undefined>;
  errorMessage: DerivedValue<string | undefined>;
  rootProps: CompositeRootProps<E>;
}

const createCompositeRootProps = <
  TValue,
  TValues extends Record<string, unknown>,
  E extends HTMLElement = HTMLDivElement,
>(
  field: FieldHandle<TValue, TValues>,
  userRootProps: CompositeRootPropsInput<E> | undefined,
  trackInput: boolean,
): CompositeRootProps<E> => {
  const internalRef = field.createElementRef<E>();
  const ref = isRef<E>(userRootProps?.ref) ? composeRefs<E>(internalRef, userRootProps.ref) : internalRef;

  if (isClient()) {
    let attachedEl: E | null = null;
    const handleFocusOut = (event: FocusEvent): void => {
      const root = internalRef();
      const nextTarget = event.relatedTarget as Node | null;
      if (!root || !nextTarget || !root.contains(nextTarget)) {
        field.handleBlur();
      }
      userRootProps?.onfocusout?.(event);
    };

    internalRef.watch((rawEl) => {
      const nextEl = rawEl as E | null;
      if (attachedEl && attachedEl !== nextEl) {
        attachedEl.removeEventListener("focusout", handleFocusOut as EventListener);
      }
      attachedEl = nextEl;
      if (nextEl) {
        nextEl.addEventListener("focusout", handleFocusOut as EventListener);
      }
    });
  }

  const rootProps: CompositeRootProps<E> = {
    ref,
  };

  if (trackInput) {
    rootProps.oninput = (event: Event) => {
      field.notifyInput();
      userRootProps?.oninput?.(event);
    };
  }

  return rootProps;
};

/**
 * Creates two-way reactive bindings for value-based `@fimbul-works/seidr-ui` controls
 * (`TextField`, `RadioGroup`, `Select`, `Combobox`, `Search`, `Slider`, `Rating`, `TimeField`).
 *
 * @template TValue
 * @template {Record<string, unknown>} TValues
 * @template {HTMLElement} [E=HTMLDivElement]
 * @param {FieldHandle<TValue, TValues>} field - Form field handle
 * @param {UiBindingOptions<E>} [options] - Optional root prop composition overrides
 * @returns {SeidrFieldBind<TValue, E>} Spreadable Seidr UI component props
 */
export const bindField = <TValue, TValues extends Record<string, unknown>, E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<TValue, TValues>,
  options?: UiBindingOptions<E>,
): SeidrFieldBind<TValue, E> => ({
  name: field.name,
  value: field.value,
  onChange: (value) => field.setValue(value),
  validationState: field.validationState,
  errorMessage: field.error,
  rootProps: createCompositeRootProps(field, options?.rootProps, true),
});

/**
 * Creates two-way reactive bindings for boolean checked `@fimbul-works/seidr-ui` controls
 * (`Checkbox`, `Switch`).
 *
 * @template {Record<string, unknown>} TValues
 * @template {HTMLElement} [E=HTMLDivElement]
 * @param {FieldHandle<boolean, TValues>} field - Boolean form field handle
 * @param {UiBindingOptions<E>} [options] - Optional root prop composition overrides
 * @returns {SeidrCheckedBind<E>} Spreadable Seidr UI component props
 */
export const bindChecked = <TValues extends Record<string, unknown>, E extends HTMLElement = HTMLDivElement>(
  field: FieldHandle<boolean, TValues>,
  options?: UiBindingOptions<E>,
): SeidrCheckedBind<E> => ({
  name: field.name,
  checked: field.value,
  onChange: (checked) => field.setValue(checked),
  validationState: field.validationState,
  errorMessage: field.error,
  rootProps: createCompositeRootProps(field, options?.rootProps, false),
});

/**
 * Creates two-way reactive bindings for `@fimbul-works/seidr-ui`'s `NumberField`
 * using its numeric `rawValue` / `onRawValueChange` contract.
 *
 * @template {number | undefined} TValue
 * @template {Record<string, unknown>} TValues
 * @template {HTMLElement} [E=HTMLDivElement]
 * @param {FieldHandle<TValue, TValues>} field - Numeric form field handle
 * @param {UiBindingOptions<E>} [options] - Optional root prop composition overrides
 * @returns {SeidrNumberFieldBind<E>} Spreadable `NumberField` props
 */
export const bindNumberField = <
  TValue extends number | undefined,
  TValues extends Record<string, unknown>,
  E extends HTMLElement = HTMLDivElement,
>(
  field: FieldHandle<TValue, TValues>,
  options?: UiBindingOptions<E>,
): SeidrNumberFieldBind<E> => ({
  name: field.name,
  rawValue: field.value as DerivedValue<number | undefined>,
  onRawValueChange: (next) => field.setValue(next as TValue),
  validationState: field.validationState,
  errorMessage: field.error,
  rootProps: createCompositeRootProps(field, options?.rootProps, true),
});

/**
 * Creates reactive bindings for `@fimbul-works/seidr-ui`'s `FileField`
 * forwarding `details.acceptedFiles` into the form field value.
 *
 * @template {File[]} TValue
 * @template {Record<string, unknown>} TValues
 * @template {HTMLElement} [E=HTMLDivElement]
 * @param {FieldHandle<TValue, TValues>} field - File list form field handle
 * @param {UiBindingOptions<E>} [options] - Optional root prop composition overrides
 * @returns {SeidrFileFieldBind<E>} Spreadable `FileField` props
 */
export const bindFileField = <
  TValue extends File[],
  TValues extends Record<string, unknown>,
  E extends HTMLElement = HTMLDivElement,
>(
  field: FieldHandle<TValue, TValues>,
  options?: UiBindingOptions<E>,
): SeidrFileFieldBind<E> => ({
  name: field.name,
  onFileChange: (details) => field.setValue(details.acceptedFiles as TValue),
  validationState: field.validationState,
  errorMessage: field.error,
  rootProps: createCompositeRootProps(field, options?.rootProps, false),
});

/**
 * Creates generic validation and focus-out bindings for any custom `FormControl`-based UI wrapper.
 *
 * @template TValue
 * @template {Record<string, unknown>} TValues
 * @template {HTMLElement} [E=HTMLDivElement]
 * @param {FieldHandle<TValue, TValues>} field - Form field handle
 * @param {UiBindingOptions<E>} [options] - Optional root prop composition overrides
 * @returns {SeidrFormControlBind<E>} Spreadable `FormControl` props
 */
export const bindFormControl = <
  TValue,
  TValues extends Record<string, unknown>,
  E extends HTMLElement = HTMLDivElement,
>(
  field: FieldHandle<TValue, TValues>,
  options?: UiBindingOptions<E>,
): SeidrFormControlBind<E> => ({
  name: field.name,
  validationState: field.validationState,
  errorMessage: field.error,
  rootProps: createCompositeRootProps(field, options?.rootProps, false),
});
