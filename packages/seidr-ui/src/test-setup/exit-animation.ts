/** Simulate one CSS effect that starts when Transition sets data-exiting. */
export function mockExitAnimation(element: Element) {
  const { promise, resolve } = Promise.withResolvers<void>();
  const animation = { playState: "running", finished: promise };
  Object.defineProperty(element, "getAnimations", {
    configurable: true,
    value: () => (element.hasAttribute("data-exiting") ? [animation] : []),
  });
  return async () => {
    resolve();
    await Promise.allSettled([promise]);
  };
}
