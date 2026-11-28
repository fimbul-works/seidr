import {
  $,
  composeRefs,
  createRef,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_LISTBOX, DATA_PART_ROOT } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { toARIABool, toDataAttr } from "../utils/reactive.js";
import type { ListboxRootProps } from "./types.js";

/**
 * Root container for a listbox widget (`role="listbox"`).
 */
export function ListboxRoot<T extends keyof SeidrElementTagNameMap = "ul">(
  props: ListboxRootProps<T> = {} as ListboxRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "ul" as T,
    instance: listbox,
    dataComponent = DATA_COMPONENT_LISTBOX,
    role = "listbox",
    ref: userRef,
    onkeydown: userOnKeyDown,
    onfocusin: userOnFocusIn,
    onfocus: userOnFocus,
    ...rest
  } = props;

  if (!listbox) {
    throw new SeidrError("ListboxRoot requires an instance coordinator");
  }

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      listbox.handleRootKeyDown(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers<FocusEvent>(userOnFocus, (e) => {
    listbox.handleRootFocus(e);
  });

  const handleFocusIn = composeEventHandlers<FocusEvent>(userOnFocusIn, (e) => {
    listbox.handleRootFocus(e);
  });

  const handleFocusInEvent: EventListener = (e) => {
    handleFocusIn(e as FocusEvent);
  };

  const rootRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(rootRef, userRef) : rootRef;

  let attachedEl: EventTarget | null = null;

  rootRef.bind((el) => {
    if (attachedEl) {
      attachedEl.removeEventListener("focusin", handleFocusInEvent);
    }
    attachedEl = el;
    if (el) {
      el.addEventListener("focusin", handleFocusInEvent);
    }
  });

  onUnmounted(() => {
    if (attachedEl) {
      attachedEl.removeEventListener("focusin", handleFocusInEvent);
      attachedEl = null;
    }
    if (isRef(userRef)) {
      userRef(null);
    }
  });

  return $(
    as,
    {
      ref: mergedRef,
      id: listbox.id,
      role,
      dataComponent,
      dataPart: DATA_PART_ROOT,
      dataOrientation: listbox.orientation,
      dataDisabled: toDataAttr(listbox.isDisabled),
      ariaOrientation: listbox.orientation,
      ariaMultiSelectable: listbox.selectionMode === "multiple" ? "true" : undefined,
      ariaDisabled: toARIABool(listbox.isDisabled),
      onkeydown: handleKeyDown,
      onfocus: handleFocus,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
