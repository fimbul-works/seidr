import { createComponent, createValue, isObservable, mount, type SeidrChild, unwrapValue } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { createMeter, Meter } from "./index.js";

describeDualMode("Meter", ({ getDocument, isSSR }) => {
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
      const m = createMeter({ id: "test-meter" });
      return m.Root({}, [m.Label({}, "Storage Space"), m.ValueLabel({}), m.Track({}, [m.Fill({})])]);
    });

    const rootEl = root.querySelector("[role='meter']") as HTMLElement;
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
    expect(rootEl.getAttribute("data-component")).toBe("Meter");
    expect(rootEl.getAttribute("data-part")).toBe("Root");
    expect(labelEl.getAttribute("data-component")).toBe("Meter");
    expect(labelEl.getAttribute("data-part")).toBe("Label");
    expect(valueLabelEl.getAttribute("data-component")).toBe("Meter");
    expect(valueLabelEl.getAttribute("data-part")).toBe("ValueLabel");
    expect(trackEl.getAttribute("data-component")).toBe("Meter");
    expect(trackEl.getAttribute("data-part")).toBe("Track");
    expect(fillEl.getAttribute("data-component")).toBe("Meter");
    expect(fillEl.getAttribute("data-part")).toBe("Fill");

    // WAI-ARIA
    expect(String(rootEl.getAttribute("aria-valuemin"))).toBe("0");
    expect(String(rootEl.getAttribute("aria-valuemax"))).toBe("100");
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("0");
    expect(rootEl.getAttribute("aria-valuetext")).toBe("0%");
    expect(valueLabelEl.textContent).toBe("0%");
    expect(rootEl.getAttribute("aria-labelledby")).toBe("test-meter-label");
  });

  it("should expose static values without observables and reactive values when dynamic", () => {
    let staticVal = 0;
    let staticPercent = 0;
    let wasStaticObservable = true;
    let reactiveVal = 0;
    let reactivePercent = 0;

    setup(() => {
      const staticMeter = createMeter({ value: 35, minValue: 0, maxValue: 100 });
      staticVal = unwrapValue(staticMeter.value);
      staticPercent = unwrapValue(staticMeter.valuePercent);
      wasStaticObservable = isObservable(staticMeter.value);

      const reactiveSource = createValue(35, { id: "meter-getter-val" });
      const reactiveMeter = createMeter({ value: reactiveSource, minValue: 0, maxValue: 100 });
      reactiveVal = unwrapValue(reactiveMeter.value);
      reactivePercent = unwrapValue(reactiveMeter.valuePercent);

      return staticMeter.Root();
    });

    expect(wasStaticObservable).toBe(false);
    expect(staticVal).toBe(35);
    expect(staticPercent).toBe(0.35);
    expect(reactiveVal).toBe(35);
    expect(reactivePercent).toBe(0.35);
  });

  it("should clamp values to minValue and maxValue", () => {
    const root = setup(() =>
      Meter({
        id: "clamped-meter",
        value: 120,
        minValue: 10,
        maxValue: 90,
        valueLabel: true,
      }),
    );

    const rootEl = root.querySelector("[role='meter']") as HTMLElement;
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("90");
    expect(rootEl.getAttribute("aria-valuetext")).toBe("100%");
  });

  it("should support custom getValueLabel", () => {
    const root = setup(() =>
      Meter({
        value: 64,
        minValue: 0,
        maxValue: 128,
        valueLabel: true,
        getValueLabel: ({ value, max }) => `${value} GB of ${max} GB`,
      }),
    );

    const rootEl = root.querySelector("[role='meter']") as HTMLElement;
    const valueLabelEl = root.querySelector("[data-part='ValueLabel']") as HTMLElement;

    expect(rootEl.getAttribute("aria-valuetext")).toBe("64 GB of 128 GB");
    expect(valueLabelEl.textContent).toBe("64 GB of 128 GB");
  });

  it("should react to reactive value updates", () => {
    const val = createValue(25, { id: "meter-test-val" });

    const root = setup(() =>
      Meter({
        value: val,
        valueLabel: true,
      }),
    );

    const rootEl = root.querySelector("[role='meter']") as HTMLElement;
    const valueLabelEl = root.querySelector("[data-part='ValueLabel']") as HTMLElement;

    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("25");
    expect(valueLabelEl.textContent).toBe("25%");

    val(75);

    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("75");
    expect(valueLabelEl.textContent).toBe("75%");
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return; // Axe requires full DOM

    const root = setup(() =>
      Meter({
        id: "axe-meter",
        label: "Storage capacity",
        value: 70,
        valueLabel: true,
      }),
    );

    // @ts-expect-error vitest-axe types
    expect(await axe(root)).toHaveNoViolations();
  });

  it("should render Header containing Label and ValueLabel in Tier 1", () => {
    const root = setup(() =>
      Meter({
        id: "header-meter",
        label: "Storage Space",
        value: 40,
        valueLabel: true,
      }),
    );

    const headerEl = root.querySelector("[data-part='Header']") as HTMLElement;
    expect(headerEl).not.toBeNull();
    expect(headerEl.getAttribute("data-component")).toBe("Meter");
    expect(headerEl.querySelector("[data-part='Label']")).not.toBeNull();
    expect(headerEl.querySelector("[data-part='ValueLabel']")).not.toBeNull();
  });

  it("should not leak 'as', omit dangling aria-labelledby, and clamp maxValue <= minValue", () => {
    const root = setup(() =>
      Meter({
        id: "safe-meter",
        as: "section",
        value: 30,
        minValue: 50,
        maxValue: 10,
        valueLabel: true,
        rootProps: {
          ariaDescribedBy: "meter-desc",
        },
      }),
    );

    const rootEl = root.querySelector("[role='meter']") as HTMLElement;
    expect(rootEl.tagName.toLowerCase()).toBe("section");
    expect(rootEl.hasAttribute("as")).toBe(false);
    expect(rootEl.hasAttribute("aria-labelledby")).toBe(false);
    expect(rootEl.getAttribute("aria-describedby")).toBe("meter-desc");
    expect(String(rootEl.getAttribute("aria-valuemin"))).toBe("50");
    expect(String(rootEl.getAttribute("aria-valuemax"))).toBe("50");
    expect(String(rootEl.getAttribute("aria-valuenow"))).toBe("50");
    expect(rootEl.getAttribute("aria-valuetext")).toBe("0%");
  });
});
