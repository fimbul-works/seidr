import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  mergeStyleProps,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_PART_REGION } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { combineReactive, toDataAttr } from "../utils/reactive.js";
import type { ToastRegionRootProps } from "./types.js";

/**
 * Root landmark container (`role="region"`) for displaying toast notifications.
 */
export function ToastRegionRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: ToastRegionRootProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: region,
    id: customId,
    role = "region",
    tabIndex = -1,
    style: userStyle,
    dataComponent,
    ...rawRest
  } = props;

  if (!region) {
    throw new SeidrError("ToastRegionRoot requires a ToastRegion instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const pointerEvents = combineReactive([region.hasToasts, region.topLayer], () =>
    region.hasToasts() ? (unwrapValue(region.topLayer) ? "auto" : undefined) : "none",
  );

  const topLayerAttr = toDataAttr(region.topLayer);

  return $<T>(
    as,
    {
      ...rest,
      id: customId ?? region.id,
      role,
      tabIndex,
      ariaLabel: ariaProps.ariaLabel ?? region.ariaLabel,
      ...(!isUndef(ariaProps.ariaLabelledBy) ? { ariaLabelledBy: ariaProps.ariaLabelledBy } : {}),
      ...(!isUndef(ariaProps.ariaDescribedBy) ? { ariaDescribedBy: ariaProps.ariaDescribedBy } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      dataTopLayer: topLayerAttr,
      dataSeidrTopLayer: topLayerAttr,
      dataComponent: dataComponent ?? region.dataComponent,
      dataPart: DATA_PART_REGION,
      style: mergeStyleProps({ pointerEvents }, userStyle),
    } as SeidrElementProps<T>,
    children,
  );
}
