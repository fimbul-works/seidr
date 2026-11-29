import {
  $,
  createValue,
  inClient,
  isObservable,
  mergeStyleProps,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_PART_PROGRESS_FILL } from "../constants.js";
import type { ToastProgressFillProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

const CSS_VAR_PROGRESS_FILL_WIDTH = "--seidr-toast-progress-fill-width";

/**
 * Visual indicator (`data-part="ProgressFill"`) representing the toast's remaining lifetime.
 */
export function ToastProgressFill<T extends keyof SeidrElementTagNameMap = "div">(
  props: ToastProgressFillProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: toast, style: userStyle, dataComponent, ...rest } = props;

  if (!toast) {
    throw new SeidrError("ToastProgressFill requires a Toast instance coordinator");
  }

  const lifeTime = createValue(100, { hydrate: false });
  let totalElapsedTime = 0;

  inClient(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const clearTick = () => {
      if (!isUndef(intervalId)) {
        clearInterval(intervalId);
        intervalId = undefined;
      }
    };

    const pauseTick = () => {
      if (!isUndef(intervalId)) {
        totalElapsedTime += Math.max(0, Date.now() - toast.closeTimerStartTime());
        clearTick();
      }
    };

    const startTick = () => {
      clearTick();
      if (!toast.isOpen() || (toast.region?.isPaused() ?? false) || unwrapValue(toast.isPersistent)) {
        return;
      }
      intervalId = setInterval(() => {
        if (!toast.isOpen()) {
          clearTick();
          return;
        }
        const elapsedTime = Date.now() - toast.closeTimerStartTime() + totalElapsedTime;
        const totalDuration = unwrapValue(toast.duration);
        const life = totalDuration > 0 ? Math.trunc(100 - (elapsedTime / totalDuration) * 100) : 0;
        lifeTime(Math.max(0, life));
      }, 16);
    };

    startTick();

    const unwatchPaused = toast.region?.isPaused.watch((paused) => {
      if (paused) {
        pauseTick();
      } else {
        startTick();
      }
    });

    const unwatchOpen = toast.isOpen.watch((open) => {
      if (!open) {
        clearTick();
      } else {
        startTick();
      }
    });

    const unwatchDuration = isObservable(toast.duration)
      ? toast.duration.watch(() => {
          totalElapsedTime = 0;
          lifeTime(100);
          startTick();
        })
      : undefined;

    const unwatchPersistent = isObservable(toast.isPersistent)
      ? toast.isPersistent.watch((persistentVal) => {
          if (persistentVal) {
            pauseTick();
          } else {
            startTick();
          }
        })
      : undefined;

    onUnmounted(() => {
      clearTick();
      unwatchPaused?.();
      unwatchOpen();
      unwatchDuration?.();
      unwatchPersistent?.();
    });
  });

  const width = lifeTime.as((pct) => `${pct}%`);

  const el = $<T>(
    as,
    {
      ...rest,
      style: mergeStyleProps({ width }, userStyle),
      dataComponent: dataComponent ?? toast.dataComponent,
      dataPart: DATA_PART_PROGRESS_FILL,
    } as SeidrElementProps<T>,
    children,
  );

  width.bind((val) => {
    el.style.setProperty(CSS_VAR_PROGRESS_FILL_WIDTH, val);
  });

  return el;
}
