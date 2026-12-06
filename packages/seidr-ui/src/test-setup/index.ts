import "vitest-axe/extend-expect";
import { expect } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";

expect.extend(axeMatchers);

global.ResizeObserver = class ResizeObserver {
  private cb: ResizeObserverCallback | null;
  constructor(cb: ResizeObserverCallback) {
    this.cb = cb;
  }
  observe() {
    queueMicrotask(() => {
      this.cb?.([], this);
    });
  }
  unobserve() {}
  disconnect() {
    this.cb = null;
  }
};

// jsdom does not implement `scrollIntoView`; several primitives (e.g. Select)
// call it during focus management when open, so provide a no-op.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}
