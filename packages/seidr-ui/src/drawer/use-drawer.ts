import {
  createValue,
  type DerivedValue,
  isObservable,
  mergeValues,
  type ReactiveValue,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { useDialog } from "../dialog/use-dialog.js";
import { mapReactive, toDataAttr } from "../utils/reactive.js";
import type {
  DrawerDataSet,
  DrawerDirection,
  DrawerSwipeEndDetail,
  DrawerSwipeOffset,
  UseDrawerProps,
  UseDrawerResult,
} from "./types.js";

export interface DrawerSwipeController {
  setSwipeState: (swiping: boolean, offset: DrawerSwipeOffset, progress: number) => void;
  finishSwipeForExit: () => void;
  resetSwipeState: () => void;
  markOutsidePrevented: (event: Event) => void;
  consumeOutsidePrevented: (event: Event) => boolean;
  onSwipeEnd?: (detail: DrawerSwipeEndDetail) => void;
}

const drawerControllers = new WeakMap<UseDrawerResult, DrawerSwipeController>();

/**
 * Retrieves the internal swipe coordinator for a Drawer instance.
 */
export function getDrawerController(drawer: UseDrawerResult): DrawerSwipeController | undefined {
  return drawerControllers.get(drawer);
}

/**
 * Headless reactive coordinator for Drawer components.
 * Composes `useDialog` with reactive edge `direction` and Overlay swipe-to-dismiss state.
 */
export function useDrawer(props: UseDrawerProps = {}): UseDrawerResult {
  const {
    id: customId,
    direction: directionProp = "bottom",
    closeOnSwipe: closeOnSwipeProp = true,
    swipeThreshold = 0.35,
    swipeVelocityThreshold = 0.5,
    onSwipeEnd,
    ...dialogProps
  } = props;

  const dialog = useDialog({
    ...dialogProps,
    id: customId ?? useId("Drawer"),
  });

  const direction: DerivedValue<DrawerDirection> = mergeValues(() => unwrapValue(directionProp), {
    parents: isObservable(directionProp) ? [directionProp] : [],
  });

  const closeOnSwipe: ReactiveValue<boolean> = mapReactive(closeOnSwipeProp, Boolean);

  const _isSwiping = createValue(false, { hydrate: false });
  const _swipeOffset = createValue<DrawerSwipeOffset>({ x: 0, y: 0 }, { hydrate: false });
  const _swipeProgress = createValue(0, { hydrate: false });

  const isSwiping = _isSwiping.as((v) => v);
  const swipeOffset = _swipeOffset.as((v) => v);
  const swipeProgress = _swipeProgress.as((v) => v);

  const resetSwipeState = (): void => {
    if (_isSwiping()) _isSwiping(false);
    const cur = _swipeOffset();
    if (cur.x !== 0 || cur.y !== 0) {
      _swipeOffset({ x: 0, y: 0 });
    }
    if (_swipeProgress() !== 0) _swipeProgress(0);
  };

  dialog.isOpen.watch((open) => {
    if (open) {
      resetSwipeState();
    }
  });

  const preventedOutsideEvents = new WeakSet<Event>();

  const dataset: DrawerDataSet = {
    ...dialog.dataset,
    dataDirection: direction,
    dataSwiping: toDataAttr(isSwiping),
  };

  const result: UseDrawerResult = {
    ...dialog,
    direction,
    closeOnSwipe,
    swipeThreshold,
    swipeVelocityThreshold,
    isSwiping,
    swipeOffset,
    swipeProgress,
    cancelSwipe: resetSwipeState,
    dataset,
  };

  drawerControllers.set(result, {
    setSwipeState: (swiping, offset, progress) => {
      _isSwiping(swiping);
      _swipeOffset(offset);
      _swipeProgress(progress);
    },
    finishSwipeForExit: () => {
      if (_isSwiping()) _isSwiping(false);
    },
    resetSwipeState,
    markOutsidePrevented: (event) => {
      preventedOutsideEvents.add(event);
    },
    consumeOutsidePrevented: (event) => {
      if (!preventedOutsideEvents.has(event)) {
        return false;
      }
      preventedOutsideEvents.delete(event);
      return true;
    },
    onSwipeEnd,
  });

  return result;
}
