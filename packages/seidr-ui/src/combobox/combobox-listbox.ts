import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  getComponentScope,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_LISTBOX } from "../constants.js";
import { combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import type { ComboboxListboxProps } from "./types.js";

/**
 * Listbox container element for options within a Combobox dropdown.
 */
export function ComboboxListbox<T extends keyof SeidrElementTagNameMap = "ul">(
  props: ComboboxListboxProps<T> = {} as ComboboxListboxProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "ul" as T,
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    id: userId,
    ref: userRef,
    onfocusin: userOnFocusIn,
    ...rawRest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxListbox requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const listboxRef = combobox.listboxRef as unknown as Ref<SeidrElementTagNameMap[T]>;
  const mergedRef = isRef(userRef) ? composeRefs<SeidrElementTagNameMap[T]>(listboxRef, userRef) : listboxRef;

  const handleFocusIn = composeEventHandlers<FocusEvent>(
    userOnFocusIn,
    (e) => {
      combobox.listbox.handleRootFocus(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocusInEvent: EventListener = (e) => {
    handleFocusIn(e as FocusEvent);
  };

  let attachedEl: EventTarget | null = null;
  const unbind = combobox.listboxRef.bind((el) => {
    if (attachedEl) {
      attachedEl.removeEventListener("focusin", handleFocusInEvent);
    }
    attachedEl = el;
    if (el) {
      el.addEventListener("focusin", handleFocusInEvent);
    }
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      unbind();
      if (attachedEl) {
        attachedEl.removeEventListener("focusin", handleFocusInEvent);
        attachedEl = null;
      }
      if (isRef(userRef)) {
        combobox.listboxRef(null);
        userRef(null);
      }
    });
  }

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: combobox.formControl.ariaLabelledBy,
  });

  return $(
    as,
    {
      ...rest,
      ref: mergedRef,
      id: userId ?? combobox.listboxId,
      role: "listbox",
      dataComponent,
      dataPart: DATA_PART_LISTBOX,
      tabIndex: -1,
      ariaOrientation: combobox.listbox.orientation,
      ariaMultiSelectable: combobox.isMultiple ? "true" : undefined,
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ...(!isUndef(ariaProps.ariaDescribedBy) ? { ariaDescribedBy: ariaProps.ariaDescribedBy } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      ariaLabelledBy,
    } as SeidrElementProps<T>,
    children,
  );
}
