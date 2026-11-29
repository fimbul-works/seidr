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
import { DATA_COMPONENT_MENUBAR, DATA_PART_ROOT } from "../constants.js";
import { resolveMenuChildren } from "../menu/menu-panel.js";
import { composeEventHandlers } from "../utils/events.js";
import type { MenubarRootProps } from "./types.js";

/**
 * Top-level root container for the Menubar system (role="menubar").
 */
export function MenubarRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenubarRootProps<T> = {} as MenubarRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    dataComponent = DATA_COMPONENT_MENUBAR,
    id: customId,
    ref: userRef,
    onkeydown: userOnKeyDown,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("MenubarRoot requires an instance coordinator");
  }

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    instance.rootRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      instance.rootRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      instance.handleRootKeyDown(e);
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      id: customId ?? instance.id,
      ref: mergedRef,
      role: "menubar",
      ariaOrientation: instance.orientation,
      dataOrientation: instance.orientation,
      dataComponent,
      dataPart: DATA_PART_ROOT,
      onkeydown: handleKeyDown,
      ...rest,
    } as SeidrElementProps<T>,
    resolveMenuChildren(children, propsChildren),
  );
}
