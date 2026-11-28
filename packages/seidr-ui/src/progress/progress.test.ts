import {
  createComponent,
  createValue,
  isObservable,
  mount,
  type SeidrChild,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { createProgress, Progress } from "./index.js";
import { ProgressHeader } from "./progress-header.js";

describeDualMode("Progress", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
  });

  const setup = (factory: () => SeidrChild) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should render default structure, roles, and semantic data attributes", () => {
    const root = setup(() => {
      const p = createProgress({ id: "test-progress" });
      return p.Root({}, [p.Label({}, "Task Progress"), p.ValueLabel({}), p.Track({}, [p.Fill({})])]);
    });

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    const labelEl = root.querySelector("[data-part='Label']") as HTMLElement;
    const valueLabelEl = root.querySelector("[data-part='ValueLabel']") as HTMLElement;
    const trackEl = root.querySelector("[data-part='Track']") as HTMLElement;
    const fillEl = root.querySelector("[data-part='Fill']") as HTMLElement;

    expect(rootEl).not.toBeNull();
    expect(labelEl).not.toBeNull();
    expect(valueLabelEl).not.toBeNull();
    expect(trackEl).not.toBeNull();
    expect(fillEl).not.toBeNull();

    // Semantic data attributes
    expect(rootEl.getAttribute("data-component")).toBe("Progress");
    expect(rootEl.getAttribute("data-part")).toBe("Root");
    expect(labelEl.getAttribute("data-component")).toBe("Progress");
    expect(labelEl.getAttribute("data-part")).toBe("Label");
    expect(valueLabelEl.getAttribute("data-component")).toBe("Progress");
    expect(valueLabelEl.getAttribute("data-part")).toBe("ValueLabel");
    expect(trackEl.getAttribute("data-component")).toBe("Progress");
    expect(trackEl.getAttribute("data-part")).toBe("Track");
    expect(fillEl.getAttribute("data-component")).toBe("Progress");
    expect(fillEl.getAttribute("data-part")).toBe("Fill");

    // WAI-ARIA
    expect(String(rootEl.getAttribute("aria-valuemin"))).toBe("0");
    expect(String(rootEl.getAttribute("aria-valuemax"))).toBe("100");
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("0");
    expect(rootEl.getAttribute("aria-valuetext")).toBe("0%");
    expect(valueLabelEl.textContent).toBe("0%");
    expect(rootEl.getAttribute("aria-labelledby")).toBe("test-progress-label");
    expect(rootEl.getAttribute("data-progress")).toBe("loading");
  });

  it("should expose static values without observables and callable getters when reactive", () => {
    let staticVal = 0;
    let staticPercent = 0;
    let wasStaticObservable = true;
    let reactiveVal = 0;
    let reactivePercent = 0;

    setup(() => {
      const staticProgress = createProgress({ value: 45, minValue: 0, maxValue: 100 });
      staticVal = unwrapValue(staticProgress.value);
      staticPercent = unwrapValue(staticProgress.valuePercent);
      wasStaticObservable = isObservable(staticProgress.value);

      const reactiveSource = createValue(45, { id: "progress-getter-val" });
      const reactiveProgress = createProgress({ value: reactiveSource, minValue: 0, maxValue: 100 });
      reactiveVal = unwrapValue(reactiveProgress.value);
      reactivePercent = unwrapValue(reactiveProgress.valuePercent);

      return staticProgress.Root();
    });

    expect(wasStaticObservable).toBe(false);
    expect(staticVal).toBe(45);
    expect(staticPercent).toBe(0.45);
    expect(reactiveVal).toBe(45);
    expect(reactivePercent).toBe(0.45);
  });

  it("should clamp values to minValue and maxValue", () => {
    const root = setup(() =>
      Progress({
        id: "clamped-progress",
        value: 150,
        minValue: 10,
        maxValue: 80,
        valueLabel: true,
      }),
    );

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("80");
    expect(rootEl.getAttribute("data-progress")).toBe("complete");
  });

  it("should support custom getValueLabel", () => {
    const root = setup(() =>
      Progress({
        value: 3,
        minValue: 0,
        maxValue: 10,
        valueLabel: true,
        getValueLabel: ({ value, max }) => `${value} of ${max} completed`,
      }),
    );

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    const valueLabelEl = root.querySelector("[data-part='ValueLabel']") as HTMLElement;

    expect(rootEl.getAttribute("aria-valuetext")).toBe("3 of 10 completed");
    expect(valueLabelEl.textContent).toBe("3 of 10 completed");
  });

  it("should handle indeterminate state", () => {
    const root = setup(() =>
      Progress({
        id: "indet-progress",
        indeterminate: true,
        label: "Syncing...",
        valueLabel: true,
      }),
    );

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    const fillEl = root.querySelector("[data-part='Fill']") as HTMLElement;

    expect(rootEl.hasAttribute("aria-valuenow")).toBe(false);
    expect(rootEl.hasAttribute("aria-valuetext")).toBe(false);
    expect(rootEl.hasAttribute("data-indeterminate")).toBe(true);
    expect(rootEl.hasAttribute("data-progress")).toBe(false);
    expect(fillEl.style.width).toBe("");
  });

  it("should react to reactive value updates", () => {
    const val = createValue(20, { id: "progress-test-val" });

    const root = setup(() =>
      Progress({
        value: val,
        valueLabel: true,
      }),
    );

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    const valueLabelEl = root.querySelector("[data-part='ValueLabel']") as HTMLElement;

    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("20");
    expect(valueLabelEl.textContent).toBe("20%");

    val(100);

    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("100");
    expect(valueLabelEl.textContent).toBe("100%");
    expect(rootEl.getAttribute("data-progress")).toBe("complete");
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return; // Axe requires full DOM

    const root = setup(() =>
      Progress({
        id: "axe-progress",
        label: "Download progress",
        value: 50,
        valueLabel: true,
      }),
    );

    // @ts-expect-error vitest-axe types
    expect(await axe(root)).toHaveNoViolations();
  });

  it("should render Header containing Label and ValueLabel in Tier 1", () => {
    const root = setup(() =>
      Progress({
        id: "header-progress",
        label: "Storage Space",
        value: 40,
        valueLabel: true,
      }),
    );

    const headerEl = root.querySelector("[data-part='Header']") as HTMLElement;
    expect(headerEl).not.toBeNull();
    expect(headerEl.getAttribute("data-component")).toBe("Progress");
    expect(headerEl.querySelector("[data-part='Label']")).not.toBeNull();
    expect(headerEl.querySelector("[data-part='ValueLabel']")).not.toBeNull();
  });

  it("should not leak the 'as' prop to DOM attributes and forward ARIA props", () => {
    const root = setup(() =>
      Progress({
        id: "poly-progress",
        as: "section",
        value: 25,
        rootProps: {
          "aria-describedby": "desc-id",
          "aria-errormessage": "err-id",
        },
      }),
    );

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    expect(rootEl.tagName.toLowerCase()).toBe("section");
    expect(rootEl.hasAttribute("as")).toBe(false);
    expect(rootEl.getAttribute("aria-describedby")).toBe("desc-id");
    expect(rootEl.getAttribute("aria-errormessage")).toBe("err-id");
  });

  it("should not emit dangling aria-labelledby when Label is absent and should sync custom Label id", () => {
    const rootNoLabel = setup(() =>
      Progress({
        id: "no-label-progress",
        value: 50,
      }),
    );
    const rootNoLabelEl = rootNoLabel.querySelector("[role='progressbar']") as HTMLElement;
    expect(rootNoLabelEl.hasAttribute("aria-labelledby")).toBe(false);

    unmount();
    target.remove();

    const rootCustomLabel = setup(() =>
      Progress({
        id: "custom-label-progress",
        label: "Custom Label",
        labelProps: { id: "my-progress-label" },
        value: 50,
      }),
    );
    const rootCustomEl = rootCustomLabel.querySelector("[role='progressbar']") as HTMLElement;
    const labelEl = rootCustomLabel.querySelector("[data-part='Label']") as HTMLElement;
    expect(labelEl.id).toBe("my-progress-label");
    expect(rootCustomEl.getAttribute("aria-labelledby")).toBe("my-progress-label");
  });

  it("should track value changes after starting indeterminate", () => {
    const indeterminate = createValue(true, { id: "progress-indet-switch" });
    const value = createValue(20, { id: "progress-val-switch" });

    const root = setup(() =>
      Progress({
        indeterminate,
        value,
        valueLabel: true,
      }),
    );

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    expect(rootEl.hasAttribute("aria-valuenow")).toBe(false);

    indeterminate(false);
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("20");

    value(75);
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("75");
  });

  it("should safely clamp when maxValue <= minValue without negative percent or NaN", () => {
    const root = setup(() =>
      Progress({
        id: "invalid-range-progress",
        value: 30,
        minValue: 50,
        maxValue: 10,
        valueLabel: true,
      }),
    );

    const rootEl = root.querySelector("[role='progressbar']") as HTMLElement;
    const fillEl = root.querySelector("[data-part='Fill']") as HTMLElement;
    expect(String(rootEl.getAttribute("aria-valuemin"))).toBe("50");
    expect(String(rootEl.getAttribute("aria-valuemax"))).toBe("50");
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("50");
    expect(rootEl.getAttribute("aria-valuetext")).toBe("0%");
    expect(fillEl.style.width).toBe("0%");
  });

  it("should throw SeidrError when ProgressHeader is rendered without an instance", () => {
    expect(() => ProgressHeader()).toThrow(SeidrError);
  });
});
