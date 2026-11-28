import {
  $,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_PAGINATION } from "../constants.js";
import { extractARIAProp } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { PaginationNextProps, PaginationPreviousProps, UsePaginationResult } from "./types.js";

export interface PaginationNavButtonConfig {
  defaultDataPart: string;
  wrapperDataPart: string;
  defaultAriaLabel: string;
  defaultLabel: string;
  getIsDisabled: (pg: UsePaginationResult) => ReactiveValue<boolean>;
  onAction: (pg: UsePaginationResult) => void;
  errorMessage: string;
}

/**
 * Shared internal builder for PaginationPrevious and PaginationNext stepper buttons.
 */
export function renderPaginationNavButton<T extends keyof SeidrElementTagNameMap = "button">(
  props: PaginationPreviousProps<T> | PaginationNextProps<T>,
  children: SeidrChild | undefined,
  config: PaginationNavButtonConfig,
): HTMLLIElement {
  const {
    as = "button" as T,
    instance: pg,
    dataComponent = DATA_COMPONENT_PAGINATION,
    dataPart = config.defaultDataPart,
    onclick,
    ...rest
  } = props;

  if (!pg) {
    throw new SeidrError(config.errorMessage);
  }

  const [userAriaLabel, cleanRest] = extractARIAProp(rest, ["aria-label", "ariaLabel"]);
  const isNavDisabled = config.getIsDisabled(pg);

  const handleClick = composeEventHandlers(
    onclick,
    () => {
      if (!unwrapValue(isNavDisabled)) {
        config.onAction(pg);
      }
    },
    { checkDefaultPrevented: true },
  );

  const button = $(
    as,
    {
      type: as === "button" ? "button" : undefined,
      tabIndex: mapReactive(isNavDisabled, (d) => (d ? -1 : undefined)),
      disabled: as === "button" ? isNavDisabled : undefined,
      ariaDisabled: toARIABool(isNavDisabled),
      ariaLabel: userAriaLabel ?? config.defaultAriaLabel,
      dataDisabled: toDataAttr(isNavDisabled),
      dataComponent,
      dataPart,
      onclick: handleClick,
      ...cleanRest,
    } as SeidrElementProps<T>,
    children ?? config.defaultLabel,
  );

  return $(
    "li",
    {
      dataComponent,
      dataPart: config.wrapperDataPart,
    },
    button,
  );
}
