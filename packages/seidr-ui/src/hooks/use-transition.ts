import {
  createValue,
  inClient,
  isClient,
  isServer,
  isValue,
  onUnmounted,
  type ReactiveValue,
  unwrapValue,
} from "@fimbul-works/seidr";

export interface TransitionStyles {
  /** Styles for mounted state. */
  in: Record<string, string | number>;

  /** Styles for unmounted state. */
  out: Record<string, string | number>;

  /** Styles for both mounted and unmounted states. */
  common?: Record<string, string | number>;
}

const TRANSITION_PHASES_MAP = {
  beforeEnter: "out",
  enter: "in",
  afterEnter: "in",
  beforeExit: "in",
  exit: "out",
  afterExit: "out",
} as const;

export type TransitionPhase = keyof typeof TRANSITION_PHASES_MAP;

export interface UseTransitionOptions {
  /** The transition styles. */
  transition: TransitionStyles;

  /** Transitions duration (in ms). */
  duration?: number;

  /** Exit transition duration (in ms). */
  exitDuration?: number;

  /** Delay before starting transitions (in ms). */
  delay?: number;

  /** Delay before starting the exit transition (in ms). */
  exitDelay?: number;

  /** Transitions timing function. */
  easing?: string;

  /** Exit transition timing function. */
  exitEasing?: string;

  /** A function that will be called when enter transition starts. */
  onBeforeEnter?: () => void;

  /** A function that will be called when enter transition ends. */
  onAfterEnter?: () => void;

  /** A function that will be called when exit transition starts. */
  onBeforeExit?: () => void;

  /** A function that will be called when exit transition ends. */
  onAfterExit?: () => void;
}

export interface UseTransitionResult {
  /** Whether the element should be kept in the DOM. */
  keepMounted: ReactiveValue<boolean>;

  /** The transition style to apply on the element. */
  style: ReactiveValue<Record<string, string | number>>;
}

const DEFAULT_DURATION = 250;
const DEFAULT_DELAY = 10;
const DEFAULT_EASING = "ease";

function getTransitionProperty(transitionStyles: TransitionStyles): string {
  return [...new Set([...Object.keys(transitionStyles.in || {}), ...Object.keys(transitionStyles.out || {})])].join(
    ", ",
  );
}

export function getTransitionStyles(params: {
  transition: TransitionStyles;
  phase: TransitionPhase;
  duration: number;
  easing?: string;
}): Record<string, string | number> {
  const shared: Record<string, string | number> = {
    "transition-duration": `${params.duration}ms`,
    ...(params.easing ? { "transition-timing-function": params.easing } : {}),
  };

  const property = getTransitionProperty(params.transition);

  return {
    ...(property ? { "transition-property": property } : {}),
    ...shared,
    ...params.transition.common,
    ...params.transition[TRANSITION_PHASES_MAP[params.phase]],
  };
}

/**
 * Primitive for managing enter/exit CSS transitions.
 * Keeps DOM elements mounted during exit transitions before unmounting.
 *
 * Ported from Kobalte's createTransition primitive.
 */
export function useTransition(shouldMount: ReactiveValue<boolean>, options: UseTransitionOptions): UseTransitionResult {
  const initialMount = Boolean(unwrapValue(shouldMount));
  const initialPhase: TransitionPhase = initialMount ? "afterEnter" : "afterExit";

  let currentDuration = initialMount
    ? (options.duration ?? DEFAULT_DURATION)
    : (options.exitDuration ?? options.duration ?? DEFAULT_DURATION);
  let currentEasing = initialMount
    ? (options.easing ?? DEFAULT_EASING)
    : (options.exitEasing ?? options.easing ?? DEFAULT_EASING);

  const initialStyle = getTransitionStyles({
    transition: options.transition,
    phase: initialPhase,
    duration: currentDuration,
    easing: currentEasing,
  });

  if (!isValue(shouldMount)) {
    return { keepMounted: initialMount, style: initialStyle };
  }

  const phase = createValue<TransitionPhase>(initialPhase, { hydrate: false });
  const keepMounted = phase.as((p) => p !== "afterExit");

  const styleState = createValue<Record<string, string | number>>(initialStyle, { hydrate: false });
  const style = styleState.as((s) => s);

  const updateStyle = () => {
    styleState(
      getTransitionStyles({
        transition: options.transition,
        phase: phase(),
        duration: currentDuration,
        easing: currentEasing,
      }),
    );
  };

  let preTimeoutId = 0;
  let postTimeoutId = 0;

  const clearTimers = () => {
    if (isClient()) {
      clearTimeout(preTimeoutId);
      clearTimeout(postTimeoutId);
    }
  };

  const handleStateChange = (mount: boolean) => {
    if (isServer()) return;

    clearTimers();

    const prefersReducedMotion =
      isClient() && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;

    currentDuration = prefersReducedMotion
      ? 0
      : mount
        ? (options.duration ?? DEFAULT_DURATION)
        : (options.exitDuration ?? options.duration ?? DEFAULT_DURATION);

    currentEasing = mount
      ? (options.easing ?? DEFAULT_EASING)
      : (options.exitEasing ?? options.easing ?? DEFAULT_EASING);

    const del = prefersReducedMotion
      ? 0
      : mount
        ? (options.delay ?? DEFAULT_DELAY)
        : (options.exitDelay ?? options.delay ?? DEFAULT_DELAY);

    const preHandler = mount ? options.onBeforeEnter : options.onBeforeExit;
    const postHandler = mount ? options.onAfterEnter : options.onAfterExit;

    phase(mount ? "beforeEnter" : "beforeExit");
    updateStyle();

    if (currentDuration === 0) {
      preHandler?.();
      postHandler?.();
      phase(mount ? "afterEnter" : "afterExit");
      updateStyle();
      return;
    }

    preTimeoutId = window.setTimeout(() => {
      preHandler?.();
      phase(mount ? "enter" : "exit");
      updateStyle();
    }, del);

    postTimeoutId = window.setTimeout(() => {
      postHandler?.();
      phase(mount ? "afterEnter" : "afterExit");
      updateStyle();
    }, del + currentDuration);
  };

  inClient(() => {
    shouldMount.watch((next) => handleStateChange(Boolean(next)));
  });

  onUnmounted(clearTimers);

  return { keepMounted, style };
}
