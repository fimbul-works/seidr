import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD, DATA_PART_INPUT } from "../constants.js";
import { getOwnerDocument } from "../utils/dom.js";
import { composeEventHandlers } from "../utils/events.js";
import type { SegmentType, TimeFieldInputProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Presentation container wrapping all interactive time segments.
 */
export function TimeFieldInput<T extends keyof SeidrElementTagNameMap = "div">(
  props: TimeFieldInputProps<T> = {} as TimeFieldInputProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    id: customId,
    ref: userRef,
    onkeydown: userOnKeyDown,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldInput requires an instance coordinator");
  }

  if (!isUndef(customId)) {
    onUnmounted(instance.formControl.registerField(customId));
  }

  const internalRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();
  internalRef.bind((el) => {
    instance.inputRef(el);
  });
  const inputRef = isRef<SeidrElementTagNameMap[T]>(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(internalRef, userRef)
    : internalRef;

  const handleKeyDown = composeEventHandlers(
    userOnKeyDown,
    (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        const activeEl = getOwnerDocument(e.currentTarget as Node | null).activeElement as HTMLElement | null;
        const seg = activeEl?.getAttribute("data-type") as SegmentType | null;
        if (seg) instance.focusPrevious(seg);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const activeEl = getOwnerDocument(e.currentTarget as Node | null).activeElement as HTMLElement | null;
        const seg = activeEl?.getAttribute("data-type") as SegmentType | null;
        if (seg) instance.focusNext(seg);
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      ref: inputRef,
      role: "presentation",
      id: customId ?? instance.formControl.fieldId,
      ...instance.formControl.dataset,
      dataComponent,
      dataPart: DATA_PART_INPUT,
      onkeydown: handleKeyDown,
      ...rest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
