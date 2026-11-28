import { $, type SeidrElementProps, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_PART_INPUT } from "../constants.js";
import { buildTextFieldControlProps } from "./text-field-control.js";
import type { TextFieldInputProps } from "./types.js";

/**
 * TextFieldInput single-line text input subcomponent.
 */
export function TextFieldInput<T extends keyof SeidrElementTagNameMap = "input">(
  props: TextFieldInputProps<T> = {} as TextFieldInputProps<T>,
): SeidrElementTagNameMap[T] {
  const { as = "input" as T, type = "text", ...restProps } = props;

  const { elementProps } = buildTextFieldControlProps<T, HTMLInputElement>({
    componentName: "TextFieldInput",
    defaultDataPart: DATA_PART_INPUT,
    getRef: (tf) => tf.inputRef,
    props: restProps,
  });

  return $<T>(as, {
    type,
    ...elementProps,
  } as SeidrElementProps<T>);
}
