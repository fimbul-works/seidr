import {
  $,
  type DerivedValue,
  getComponentScope,
  isObservable,
  type ObservableValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TABS, DATA_PART_CONTENT } from "../constants.js";
import { combineReactive, orReactive, toDataAttr } from "../utils/reactive.js";
import type { TabsContentProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Contains the content associated with a tab trigger (role="tabpanel").
 */
export function TabsContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: TabsContentProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] | null | ObservableValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: tabs,
    value,
    forceMount = false,
    id: customId,
    tabIndex = 0,
    dataComponent = DATA_COMPONENT_TABS,
    dataPart = DATA_PART_CONTENT,
    ...rest
  } = props;

  if (!tabs) {
    throw new SeidrError("TabsContent requires an instance coordinator");
  }

  if (!value) {
    throw new SeidrError("TabsContent requires a 'value' prop");
  }

  if (!isUndef(customId)) {
    const cleanupContentId = tabs.registerContentId(value, customId);
    getComponentScope()?.onUnmounted(cleanupContentId);
  }

  const isSelected = tabs.isSelected(value);
  const contentId = customId ?? tabs.getContentId(value);
  const triggerId = tabs.getTriggerId(value);

  const shouldMount = orReactive(forceMount, isSelected);
  const hidden =
    isObservable(forceMount) || forceMount
      ? combineReactive([forceMount, isSelected], () =>
          unwrapValue(forceMount) ? !unwrapValue(isSelected) : undefined,
        )
      : undefined;

  const renderPanel = (): SeidrElementTagNameMap[T] =>
    $(
      as,
      {
        id: contentId,
        role: "tabpanel",
        tabIndex,
        ariaLabelledBy: triggerId,
        ...tabs.dataset,
        dataSelected: toDataAttr(isSelected),
        hidden,
        dataComponent,
        dataPart,
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );

  if (isObservable(shouldMount)) {
    return Show(shouldMount, renderPanel) as DerivedValue<SeidrElementTagNameMap[T] | null>;
  }

  return shouldMount ? renderPanel() : null;
}
