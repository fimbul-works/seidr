import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SELECT, DATA_PART_LISTBOX } from "../constants.js";
import { combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { toARIABool } from "../utils/reactive.js";
import type { SelectListboxProps } from "./types.js";

/**
 * Listbox container element for options within a Select dropdown.
 */
export function SelectListbox<T extends keyof SeidrElementTagNameMap = "ul">(
  props: SelectListboxProps<T> = {} as SelectListboxProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "ul" as T,
    instance: select,
    dataComponent = DATA_COMPONENT_SELECT,
    id: userId,
    ref: userRef,
    onkeydown: userOnKeyDown,
    onfocusin: userOnFocusIn,
    ...rawRest
  } = props;

  if (!select) {
    throw new SeidrError("SelectListbox requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const internalRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    select.listboxRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      select.listboxRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        select.close();
        return;
      }

      select.listbox.handleRootKeyDown(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocusIn = composeEventHandlers<FocusEvent>(
    userOnFocusIn,
    (e) => {
      select.listbox.handleRootFocus(e);
    },
    { checkDefaultPrevented: true },
  );

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: select.formControl.labelId,
  });

  return $(
    as,
    {
      ref: mergedRef,
      id: userId ?? select.listboxId,
      role: "listbox",
      dataComponent,
      dataPart: DATA_PART_LISTBOX,
      tabIndex: -1,
      ariaOrientation: select.listbox.orientation,
      ariaMultiSelectable: toARIABool(select.isMultiple),
      ariaLabel: ariaProps.ariaLabel,
      ariaLabelledBy,
      ariaDescribedBy: ariaProps.ariaDescribedBy,
      ariaErrorMessage: ariaProps.ariaErrorMessage,
      onkeydown: handleKeyDown,
      onfocusin: handleFocusIn,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
