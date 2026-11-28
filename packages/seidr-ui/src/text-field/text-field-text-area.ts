import {
  $,
  inClient,
  isObservable,
  onMounted,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_PART_TEXT_AREA } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive } from "../utils/reactive.js";
import { buildTextFieldControlProps } from "./text-field-control.js";
import type { TextFieldTextAreaProps } from "./types.js";

function adjustHeight(el: HTMLTextAreaElement): void {
  const prevAlignment = el.style.alignSelf;
  const prevOverflow = el.style.overflow;

  const isFirefox = typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("firefox");
  if (!isFirefox) {
    el.style.overflow = "hidden";
  }

  el.style.alignSelf = "start";
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`;
  el.style.overflow = prevOverflow;
  el.style.alignSelf = prevAlignment;
}

/**
 * TextFieldTextArea multi-line textarea subcomponent with optional auto-resizing
 * and submit-on-enter capabilities.
 */
export function TextFieldTextArea<T extends keyof SeidrElementTagNameMap = "textarea">(
  props: TextFieldTextAreaProps<T> = {} as TextFieldTextAreaProps<T>,
): SeidrElementTagNameMap[T] {
  const { as = "textarea" as T, autoResize = false, submitOnEnter = false, onkeydown, ...restProps } = props;

  const { tf, effectiveValue, elementProps } = buildTextFieldControlProps<T, HTMLTextAreaElement>({
    componentName: "TextFieldTextArea",
    defaultDataPart: DATA_PART_TEXT_AREA,
    getRef: (inst) => inst.textAreaRef,
    props: restProps,
  });

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    onkeydown,
    (e) => {
      if (unwrapValue(submitOnEnter) && e.key === "Enter" && !e.shiftKey) {
        const el = e.currentTarget;
        if (el instanceof HTMLTextAreaElement && el.form) {
          el.form.requestSubmit();
          e.preventDefault();
        }
      }
    },
    { checkDefaultPrevented: true },
  );

  if (autoResize !== false) {
    inClient(() => {
      const resizeIfEnabled = () => {
        if (!unwrapValue(autoResize)) return;
        const el = tf.textAreaRef();
        if (el) adjustHeight(el);
      };

      onMounted(resizeIfEnabled);

      if (isObservable<string>(effectiveValue)) {
        effectiveValue.watch(resizeIfEnabled);
      }
      if (isObservable<boolean>(autoResize)) {
        autoResize.watch(resizeIfEnabled);
      }
    });
  }

  const ariaMultiLine = mapReactive(submitOnEnter, (submit) => (submit ? "false" : undefined));

  return $<T>(as, {
    ...elementProps,
    onkeydown: handleKeyDown,
    ariaMultiLine,
  } as SeidrElementProps<T>);
}
