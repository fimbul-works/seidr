import {
  $,
  composeRefs,
  createRef,
  isRef,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TABS, DATA_PART_TRIGGER } from "../constants.js";
import { createSelectionDataSet } from "../utils/dataset.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, orReactive, toARIABool, toARIABoolStrict } from "../utils/reactive.js";
import type { TabsTriggerProps } from "./types.js";

/**
 * Interactive button that activates its associated tab panel (role="tab").
 */
export function TabsTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: TabsTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: tabs,
    value,
    disabled = false,
    ref: userRef,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    onfocus: userOnFocus,
    id: customId,
    type = "button",
    tabIndex: customTabIndex,
    dataComponent = DATA_COMPONENT_TABS,
    dataPart = DATA_PART_TRIGGER,
    ...rest
  } = props;

  if (!tabs) {
    throw new SeidrError("TabsTrigger requires an instance coordinator");
  }

  if (!value) {
    throw new SeidrError("TabsTrigger requires a 'value' prop");
  }

  const effectiveDisabled = orReactive(tabs.isDisabled, disabled);

  const internalRef = createRef<HTMLElement>();
  const triggerRef = (isRef<HTMLElement>(userRef)
    ? composeRefs<HTMLElement>(internalRef, userRef)
    : internalRef) as unknown as Ref<SeidrElementTagNameMap[T]>;

  internalRef.bind((el) => {
    if (el) {
      return tabs.registerTrigger(value, el, effectiveDisabled, customId);
    }
  });

  const isSelected = tabs.isSelected(value);

  const tabIndex =
    customTabIndex ??
    combineReactive([effectiveDisabled, tabs.focusedKey], () => {
      if (unwrapValue(effectiveDisabled)) return undefined;
      return tabs.focusedKey() === value ? 0 : -1;
    });

  const handleClick = composeEventHandlers(
    userOnClick,
    () => {
      if (unwrapValue(effectiveDisabled)) return;
      tabs.setSelectedValue(value);
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers(
    userOnKeyDown,
    (e: KeyboardEvent) => {
      tabs.handleKeyDown(e, value);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers(userOnFocus, () => {
    tabs.focusedKey(value);
  });

  const triggerId = customId ?? tabs.getTriggerId(value);
  const contentId = tabs.getContentId(value);
  const isNativeBtnOrInput = as === "button" || as === "input";

  return $(
    as,
    {
      id: triggerId,
      ref: triggerRef,
      type: isNativeBtnOrInput ? type : undefined,
      role: "tab",
      tabIndex,
      disabled: isNativeBtnOrInput ? effectiveDisabled : undefined,
      onclick: handleClick,
      onkeydown: handleKeyDown,
      onfocus: handleFocus,
      ariaSelected: toARIABoolStrict(isSelected),
      ariaDisabled: toARIABool(effectiveDisabled),
      ariaControls: combineReactive([isSelected, contentId], () =>
        unwrapValue(isSelected) ? unwrapValue(contentId) : undefined,
      ),
      dataKey: value,
      ...tabs.dataset,
      ...createSelectionDataSet({ isSelected, isDisabled: effectiveDisabled }),
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
