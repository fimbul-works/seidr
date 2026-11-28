import {
  $,
  composeRefs,
  isRef,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_PAGINATION, DATA_PART_ROOT } from "../constants.js";
import { extractARIAProp } from "../utils/aria.js";
import { toDataAttr } from "../utils/reactive.js";
import type { PaginationRootProps } from "./types.js";

/**
 * PaginationRoot is the outer `<nav>` container for pagination controls.
 */
export function PaginationRoot<T extends keyof SeidrElementTagNameMap = "nav">(
  props: PaginationRootProps<T> = {} as PaginationRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "nav" as T,
    instance: pg,
    ariaLabel,
    ref: userRef,
    dataComponent = DATA_COMPONENT_PAGINATION,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!pg) {
    throw new SeidrError("PaginationRoot requires an instance coordinator");
  }

  const [kebabAriaLabel, cleanRest] = extractARIAProp(rest, ["aria-label"]);
  const resolvedAriaLabel = ariaLabel ?? kebabAriaLabel ?? "Pagination";
  const ref = (isRef<HTMLElement>(userRef)
    ? composeRefs<HTMLElement>(pg.rootRef, userRef)
    : pg.rootRef) as unknown as Ref<SeidrElementTagNameMap[T]>;

  return $(
    as,
    {
      ariaLabel: resolvedAriaLabel,
      ref,
      dataDisabled: toDataAttr(pg.isDisabled),
      dataComponent,
      dataPart,
      ...cleanRest,
    } as SeidrElementProps<T>,
    children,
  );
}
