import {
  $,
  composeRefs,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TEXT_FIELD, DATA_PART_ROOT } from "../constants.js";
import type { TextFieldRootProps } from "./types.js";

/**
 * TextFieldRoot container element (role="group").
 */
export function TextFieldRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: TextFieldRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: tf,
    id,
    ref: userRef,
    dataComponent = DATA_COMPONENT_TEXT_FIELD,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!tf) {
    throw new SeidrError("TextFieldRoot requires an instance coordinator");
  }

  let effectiveRef: Ref<HTMLElement> = tf.rootRef;
  if (isRef<HTMLElement>(userRef)) {
    effectiveRef = composeRefs<HTMLElement>(tf.rootRef, userRef);
    onUnmounted(() => {
      tf.rootRef(null);
      userRef(null);
    });
  }

  return $(
    as,
    {
      role: "group",
      id: id ?? tf.id,
      ref: effectiveRef as unknown as Ref<SeidrElementTagNameMap[T]>,
      ...tf.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
