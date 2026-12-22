import { isUndef } from "@fimbul-works/hvat";
import {
  composeRefs,
  isRef,
  type Ref,
  type SeidrChild,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { Button, type ButtonProps } from "../button.js";
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_TRIGGER } from "../constants.js";
import { extractARIAProp, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, orReactive, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import { PasswordFieldIndicator } from "./password-field-indicator.js";
import type { PasswordFieldTriggerProps } from "./types.js";

/**
 * PasswordFieldTrigger toggle button that switches the Input between password and clear-text modes.
 */
export function PasswordFieldTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: PasswordFieldTriggerProps<T> = {} as PasswordFieldTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: pf,
    disabled,
    ref: userRef,
    onpointerdown: userOnPointerDown,
    onclick: userOnClick,
    dataComponent = DATA_COMPONENT_PASSWORD_FIELD,
    dataPart = DATA_PART_TRIGGER,
    ...rawRest
  } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldTrigger requires an instance coordinator");
  }

  const [aria, afterAria] = extractARIAProps(rawRest);
  const [ariaControls, rest] = extractARIAProp(afterAria, ["aria-controls", "ariaControls"]);

  const effectiveDisabled = !isUndef(disabled)
    ? orReactive(pf.formControl.isDisabled, pf.formControl.isReadOnly, disabled)
    : orReactive(pf.formControl.isDisabled, pf.formControl.isReadOnly);

  const defaultAriaLabel = mapReactive(pf.isVisible, (visible) =>
    visible ? pf.translations.hidePassword : pf.translations.showPassword,
  );

  const composedRef = isRef<HTMLElement>(userRef) ? composeRefs<HTMLElement>(pf.triggerRef, userRef) : pf.triggerRef;
  const effectiveRef = composedRef as unknown as Ref<SeidrElementTagNameMap[T]>;

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    userOnPointerDown,
    (e) => {
      if (unwrapValue(effectiveDisabled)) return;
      const inputEl = pf.inputRef();
      // Keep focus and caret position on the input when clicking the toggle with a pointer.
      if (inputEl && inputEl.ownerDocument.activeElement === inputEl) {
        e.preventDefault();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      if (unwrapValue(effectiveDisabled)) return;
      const inputEl = pf.inputRef();
      const isInputFocused = Boolean(inputEl && inputEl.ownerDocument.activeElement === inputEl);
      const selectionStart = isInputFocused ? inputEl!.selectionStart : null;
      const selectionEnd = isInputFocused ? inputEl!.selectionEnd : null;
      const selectionDirection = isInputFocused ? (inputEl!.selectionDirection ?? undefined) : undefined;

      pf.toggleVisibility();

      if (isInputFocused && inputEl && selectionStart !== null && selectionEnd !== null) {
        try {
          inputEl.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
        } catch {
          // Some browsers/environments restrict selection range updates immediately after type changes.
        }
      }
    },
    { checkDefaultPrevented: true },
  );

  const content: SeidrChild = !isUndef(children) ? children : PasswordFieldIndicator({ instance: pf });

  return Button<T>(
    {
      ...rest,
      as,
      ref: effectiveRef,
      disabled: effectiveDisabled,
      ariaPressed: toARIABoolStrict(pf.isVisible),
      ariaControls: ariaControls ?? pf.formControl.fieldId,
      ariaLabel: aria.ariaLabel ?? defaultAriaLabel,
      dataPressed: toDataAttr(pf.isVisible),
      dataVisible: toDataAttr(pf.isVisible),
      dataComponent,
      dataPart,
      onpointerdown: handlePointerDown,
      onclick: handleClick,
    } as ButtonProps<T>,
    content,
  );
}
