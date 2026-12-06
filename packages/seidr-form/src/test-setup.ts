// jsdom environment polyfills for Seidr UI composite form controls (e.g. Select)
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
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
}

if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}
