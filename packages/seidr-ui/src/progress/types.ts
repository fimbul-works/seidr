import type {
  CleanupFunction,
  ObservableValue,
  ReactiveStyleDeclaration,
  ReactiveValue,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { DataAttrValue } from "../utils/dataset.js";

export interface ProgressDataSet {
  /** Progress completion state: "loading" | "complete" | undefined. */
  dataProgress?: ReactiveValue<"loading" | "complete" | undefined>;
  /** Present (`""`) when indeterminate, `undefined` otherwise. */
  dataIndeterminate?: DataAttrValue;
}

export interface GetProgressValueLabelParams {
  value: number;
  min: number;
  max: number;
}

export interface UseProgressOptions {
  /** The unique ID of the progress bar. */
  id?: string;

  /** Current numeric value. */
  value?: ReactiveValue<number>;

  /**
   * The minimum value permitted.
   * @default 0
   */
  minValue?: number;

  /**
   * The maximum value permitted.
   * @default 100
   */
  maxValue?: number;

  /**
   * Whether the progress is in an indeterminate state.
   * @default false
   */
  indeterminate?: ReactiveValue<boolean>;

  /** Custom formatter for the displayed value text. */
  getValueLabel?: (params: GetProgressValueLabelParams) => string;

  /**
   * WAI-ARIA role for the component root.
   * @default "progressbar"
   */
  role?: "progressbar" | "meter";

  /**
   * Component semantic name for CSS annotations.
   * @default "Progress"
   */
  dataComponent?: string;
}

export interface UseProgressResult {
  /** Unique identifier for the progress element. */
  id: string;

  /** WAI-ARIA role for the component root. */
  role: "progressbar" | "meter";

  /** Component semantic name for CSS annotations. */
  dataComponent: string;

  /** Current clamped value (static number or derived observable). */
  value: ReactiveValue<number>;

  /** Percentage (0 to 1, static number or derived observable). */
  valuePercent: ReactiveValue<number>;

  /** Formatted text label for the current value (e.g. "45%"), or `undefined` when indeterminate. */
  valueLabel: ReactiveValue<string | undefined>;

  /** Indeterminate state (static boolean or derived observable). */
  isIndeterminate: ReactiveValue<boolean>;

  /** Progress completion state: "loading" | "complete" | undefined. */
  progressState: ReactiveValue<"loading" | "complete" | undefined>;

  /** Minimum permitted value. */
  minValue: number;

  /** Maximum permitted value (clamped to be >= minValue). */
  maxValue: number;

  /** CSS fill width string: "45%" (or undefined when indeterminate). */
  fillWidth: ReactiveValue<string | undefined>;

  /** Registered label element ID for `aria-labelledby`, or `undefined` when no label is present. */
  labelId: ObservableValue<string | undefined>;

  /** Registers the mounted label element ID and returns a cleanup callback. */
  registerLabel: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;

  /** Shared reactive/static `data-*` attributes for Progress subcomponents. */
  dataset: ProgressDataSet;
}

export type ProgressInstance = UseProgressResult & {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ProgressRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Header: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ProgressHeaderProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Track: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ProgressTrackProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Fill: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ProgressFillProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Label: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<ProgressLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ValueLabel: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<ProgressValueLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
};

export interface ProgressSubcomponentProps {
  /** The internal Progress coordinator instance. Required for subcomponents. */
  instance?: UseProgressResult;
  id?: ReactiveValue<string>;
  style?: ReactiveStyleDeclaration;
  role?: "progressbar" | "meter";
  dataComponent?: string;
}

export type ProgressRootProps<T extends keyof SeidrElementTagNameMap = "div"> = SeidrElementProps<T> &
  ProgressSubcomponentProps & {
    as?: T;
  };

export type ProgressHeaderProps<T extends keyof SeidrElementTagNameMap = "div"> = SeidrElementProps<T> &
  ProgressSubcomponentProps & {
    as?: T;
  };

export type ProgressTrackProps<T extends keyof SeidrElementTagNameMap = "div"> = SeidrElementProps<T> &
  ProgressSubcomponentProps & {
    as?: T;
  };

export type ProgressFillProps<T extends keyof SeidrElementTagNameMap = "div"> = SeidrElementProps<T> &
  ProgressSubcomponentProps & {
    as?: T;
  };

export type ProgressLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = SeidrElementProps<T> &
  ProgressSubcomponentProps & {
    as?: T;
  };

export type ProgressValueLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = SeidrElementProps<T> &
  ProgressSubcomponentProps & {
    as?: T;
  };

export interface ProgressProps extends UseProgressOptions {
  /** Polymorphic tag name for the root element. Defaults to "div". */
  as?: keyof SeidrElementTagNameMap;

  /** Accessible label text or element. */
  label?: SeidrChild;

  /**
   * Whether to display the value label, or custom value label children.
   * When true, displays default percentage text (e.g. "45%").
   */
  valueLabel?: boolean | SeidrChild;

  /** Props passed directly to Progress.Root. */
  rootProps?: Omit<ProgressRootProps<"div">, "instance">;

  /** Props passed directly to Progress.Header. */
  headerProps?: Omit<ProgressHeaderProps<"div">, "instance">;

  /** Props passed directly to Progress.Track. */
  trackProps?: Omit<ProgressTrackProps<"div">, "instance">;

  /** Props passed directly to Progress.Fill. */
  fillProps?: Omit<ProgressFillProps<"div">, "instance">;

  /** Props passed directly to Progress.Label. */
  labelProps?: Omit<ProgressLabelProps<"span">, "instance">;

  /** Props passed directly to Progress.ValueLabel. */
  valueLabelProps?: Omit<ProgressValueLabelProps<"span">, "instance">;

  /** Additional children rendered inside Progress.Root. */
  children?: SeidrChild;
}
