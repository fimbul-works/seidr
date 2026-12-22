import {
  createComponent,
  createRef,
  createValue,
  isValue,
  mount,
  type ReactiveValue,
  type SeidrChild,
  unwrapValue,
} from "@fimbul-works/seidr";
import { $div, $form } from "@fimbul-works/seidr/html";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import type { ValidationState } from "../form-control/types.js";
import { resetDirection, useDirection } from "../hooks/use-direction.js";
import { createSlider, Slider, type SliderInstance, type SliderOrientation } from "./index.js";

describeDualMode("Slider", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
    resetDirection();
    vi.restoreAllMocks();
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
      const slider = createSlider({ id: "test-slider", defaultValue: 40 });
      return slider.Root({}, [
        slider.Label({}, "Volume"),
        slider.ValueLabel({}),
        slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 }), slider.Input({ index: 0 })]),
      ]);
    });

    const rootEl = root.querySelector("#test-slider") as HTMLElement;
    const labelEl = root.querySelector("label") as HTMLLabelElement;
    const valueLabelEl = root.querySelector("[data-part='ValueLabel']") as HTMLElement;
    const trackEl = root.querySelector("[data-part='Track']") as HTMLElement;
    const fillEl = root.querySelector("[data-part='Fill']") as HTMLElement;
    const thumbEl = root.querySelector("[role='slider']") as HTMLElement;
    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;

    expect(rootEl).not.toBeNull();
    expect(labelEl).not.toBeNull();
    expect(valueLabelEl).not.toBeNull();
    expect(trackEl).not.toBeNull();
    expect(fillEl).not.toBeNull();
    expect(thumbEl).not.toBeNull();
    expect(inputEl).not.toBeNull();

    // Semantic data-component and data-part annotations
    expect(rootEl.getAttribute("data-component")).toBe("Slider");
    expect(rootEl.getAttribute("data-part")).toBe("Root");
    expect(labelEl.getAttribute("data-component")).toBe("Slider");
    expect(labelEl.getAttribute("data-part")).toBe("Label");
    expect(valueLabelEl.getAttribute("data-component")).toBe("Slider");
    expect(valueLabelEl.getAttribute("data-part")).toBe("ValueLabel");
    expect(trackEl.getAttribute("data-component")).toBe("Slider");
    expect(trackEl.getAttribute("data-part")).toBe("Track");
    expect(fillEl.getAttribute("data-component")).toBe("Slider");
    expect(fillEl.getAttribute("data-part")).toBe("Fill");
    expect(thumbEl.getAttribute("data-component")).toBe("Slider");
    expect(thumbEl.getAttribute("data-part")).toBe("Thumb");
    expect(inputEl.getAttribute("data-component")).toBe("Slider");
    expect(inputEl.getAttribute("data-part")).toBe("Input");

    // Label htmlFor association
    expect(labelEl.getAttribute("for")).toBe("test-slider-input-0");

    // WAI-ARIA roles & attributes
    expect(rootEl.getAttribute("role")).toBe("group");
    expect(rootEl.getAttribute("data-orientation")).toBe("horizontal");
    expect(thumbEl.getAttribute("role")).toBe("slider");
    expect(String(thumbEl.getAttribute("tabindex"))).toBe("0");
    expect(String(thumbEl.getAttribute("aria-valuemin"))).toBe("0");
    expect(String(thumbEl.getAttribute("aria-valuemax"))).toBe("100");
    expect(String(thumbEl.getAttribute("aria-valuenow"))).toBe("40");
    expect(thumbEl.getAttribute("aria-valuetext")).toBe("40");
    expect(thumbEl.getAttribute("aria-orientation")).toBe("horizontal");
    expect(thumbEl.getAttribute("aria-labelledby")).toBe("test-slider-label");

    // touch-action: none on track and thumb
    expect(thumbEl.style.touchAction).toBe("none");
    expect(trackEl.style.touchAction).toBe("none");

    // Native hidden input
    expect(String(inputEl.getAttribute("tabindex"))).toBe("-1");
    expect(String(inputEl.getAttribute("min"))).toBe("0");
    expect(String(inputEl.getAttribute("max"))).toBe("100");
    expect(String(inputEl.getAttribute("value"))).toBe("40");
    expect(inputEl.getAttribute("aria-labelledby")).toBe("test-slider-label");
  });

  it("should support values() as a callable synchronous getter", () => {
    let capturedValues: number[] = [];

    setup(() => {
      const slider = createSlider({ id: "callable-slider", defaultValue: [25, 75] });
      capturedValues = unwrapValue(slider.values);
      return slider.Root({}, [
        slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 }), slider.Thumb({ index: 1 })]),
      ]);
    });

    expect(capturedValues).toEqual([25, 75]);
  });

  it("should handle all 4 arrow keys, Shift+Arrow, PageUp/PageDown, and Home/End", () => {
    let instanceRef: SliderInstance | undefined;
    const onChangeEnd = vi.fn();

    const root = setup(() => {
      const slider = createSlider({ id: "kb-slider", defaultValue: 50, step: 5, onChangeEnd });
      instanceRef = slider;
      return slider.Root({}, [slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 })])]);
    });

    const thumb = root.querySelector("[role='slider']") as HTMLElement;

    if (!isSSR) {
      // ArrowRight: 50 -> 55
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([55]);
      expect(thumb.getAttribute("aria-valuenow")).toBe("55");

      // ArrowUp: 55 -> 60
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([60]);

      // ArrowLeft: 60 -> 55
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([55]);

      // ArrowDown: 55 -> 50
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([50]);

      // Shift+ArrowRight: 50 -> 60 (pageSize = 10)
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([60]);

      // Shift+ArrowDown: 60 -> 50
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", shiftKey: true, bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([50]);

      // PageUp: 50 -> 60
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([60]);

      // PageDown: 60 -> 50
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([50]);

      // End: 50 -> 100
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([100]);

      // Home: 100 -> 0
      thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([0]);

      expect(onChangeEnd).toHaveBeenCalledTimes(10);
    }
  });

  it("should respect RTL direction via useDirection and dir='rtl' attribute", () => {
    if (isSSR) return;

    // 1. Via useDirection("rtl")
    let rtlSlider: SliderInstance | undefined;
    const root1 = setup(() => {
      useDirection("rtl");
      const slider = createSlider({ id: "rtl-hook-slider", defaultValue: 50, step: 5 });
      rtlSlider = slider;
      return slider.Root({}, [slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 })])]);
    });

    const thumb1 = root1.querySelector("[role='slider']") as HTMLElement;
    // In RTL horizontal, ArrowLeft increments and ArrowRight decrements
    thumb1.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(rtlSlider ? unwrapValue(rtlSlider.values) : undefined).toEqual([55]);
    thumb1.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(rtlSlider ? unwrapValue(rtlSlider.values) : undefined).toEqual([50]);
    // ArrowUp still increments, ArrowDown still decrements
    thumb1.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(rtlSlider ? unwrapValue(rtlSlider.values) : undefined).toEqual([55]);

    unmount();
    target.remove();
    resetDirection();

    // 2. Via ancestor <div dir="rtl">
    let domRtlSlider: SliderInstance | undefined;
    const root2 = setup(() => {
      const slider = createSlider({ id: "rtl-dom-slider", defaultValue: 40, step: 10 });
      domRtlSlider = slider;
      return $div({ dir: "rtl" }, [slider.Root({}, [slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 })])])]);
    });

    const thumb2 = root2.querySelector("[role='slider']") as HTMLElement;
    thumb2.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(domRtlSlider ? unwrapValue(domRtlSlider.values) : undefined).toEqual([50]);
    thumb2.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(domRtlSlider ? unwrapValue(domRtlSlider.values) : undefined).toEqual([40]);
  });

  it("should support vertical orientation", () => {
    const root = setup(() => {
      const slider = createSlider({ id: "vert-slider", orientation: "vertical", defaultValue: 30 });
      return slider.Root({}, [slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 })])]);
    });

    const rootEl = root.querySelector("#vert-slider") as HTMLElement;
    const thumbEl = root.querySelector("[role='slider']") as HTMLElement;

    expect(rootEl.getAttribute("data-orientation")).toBe("vertical");
    expect(thumbEl.getAttribute("aria-orientation")).toBe("vertical");
  });

  it("should enforce disabled and readOnly states reactively", () => {
    const disabled = createValue(true, { hydrate: false });
    const readOnly = createValue(false, { hydrate: false });
    const validationState = createValue<ValidationState | undefined>(undefined, { hydrate: false });
    const required = createValue(false, { hydrate: false });
    const orientation = createValue<SliderOrientation>("horizontal", { hydrate: false });
    let instanceRef: SliderInstance | undefined;

    const root = setup(() => {
      const slider = createSlider({
        id: "reactive-slider",
        disabled,
        readOnly,
        validationState,
        required,
        orientation,
        defaultValue: 50,
      });
      instanceRef = slider;
      return slider.Root({}, [
        slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 }), slider.Input({ index: 0 })]),
      ]);
    });

    const rootEl = root.querySelector("#reactive-slider") as HTMLElement;
    const thumbEl = root.querySelector("[role='slider']") as HTMLElement;
    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;

    expect(rootEl.hasAttribute("data-disabled")).toBe(true);
    expect(thumbEl.getAttribute("aria-disabled")).toBe("true");
    expect(thumbEl.hasAttribute("tabindex")).toBe(false);

    if (!isSSR) {
      thumbEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([50]);

      // Toggle disabled off, readOnly on, required on, validationState invalid, orientation vertical
      disabled(false);
      readOnly(true);
      required(true);
      validationState("invalid");
      orientation("vertical");

      expect(rootEl.hasAttribute("data-disabled")).toBe(false);
      expect(rootEl.hasAttribute("data-readonly")).toBe(true);
      expect(rootEl.hasAttribute("data-required")).toBe(true);
      expect(rootEl.hasAttribute("data-invalid")).toBe(true);
      expect(rootEl.getAttribute("data-orientation")).toBe("vertical");

      expect(thumbEl.getAttribute("tabindex")).toBe("0");
      expect(thumbEl.getAttribute("aria-readonly")).toBe("true");
      expect(thumbEl.getAttribute("aria-required")).toBe("true");
      expect(thumbEl.getAttribute("aria-invalid")).toBe("true");
      expect(thumbEl.getAttribute("aria-orientation")).toBe("vertical");

      expect(inputEl.hasAttribute("required")).toBe(true);
      expect(inputEl.hasAttribute("readonly")).toBe(true);
      expect(inputEl.getAttribute("aria-invalid")).toBe("true");

      // ReadOnly still blocks mutation
      thumbEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([50]);

      // Turning off readOnly allows mutation
      readOnly(false);
      thumbEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([51]);
    }
  });

  it("should handle controlled DerivedValue and static values without crashing", () => {
    if (isSSR) return;

    const source = createValue([30]);
    const derived = source.as((v) => v);
    const onChange = vi.fn((next: number[]) => source(next));

    const root = setup(() =>
      Slider({
        id: "derived-slider",
        value: derived,
        step: 5,
        onChange,
      }),
    );

    const thumb = root.querySelector("[role='slider']") as HTMLElement;
    expect(thumb.getAttribute("aria-valuenow")).toBe("30");

    // Must not crash when mutating a read-only DerivedValue; delegates to onChange
    thumb.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(onChange).toHaveBeenCalledWith([35]);
    expect(source()).toEqual([35]);
    expect(thumb.getAttribute("aria-valuenow")).toBe("35");

    unmount();
    target.remove();

    // Static scalar value
    const onStaticChange = vi.fn();
    const root2 = setup(() =>
      Slider({
        id: "static-slider",
        value: 40,
        step: 10,
        onChange: onStaticChange,
      }),
    );
    const thumb2 = root2.querySelector("[role='slider']") as HTMLElement;
    thumb2.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(onStaticChange).toHaveBeenCalledWith([50]);
    // Controlled static value remains unchanged unless owner updates it
    expect(thumb2.getAttribute("aria-valuenow")).toBe("40");
  });

  it("should integrate FormControl (Label as='span', Description, ErrorMessage Show(isInvalid), ARIA merging)", () => {
    const validationState = createValue<ValidationState | undefined>(undefined, { hydrate: false });

    const root = setup(() => {
      const slider = createSlider({
        id: "fc-slider",
        defaultValue: 50,
        validationState,
        required: true,
      });
      return slider.Root({}, [
        slider.Label({ as: "span" }, "Range"),
        slider.Track({}, [
          slider.Fill({}),
          slider.Thumb({
            index: 0,
            ariaDescribedBy: "custom-desc",
            ariaErrorMessage: "custom-err",
          }),
          slider.Input({
            index: 0,
            ariaDescribedBy: "custom-input-desc",
            ariaErrorMessage: "custom-input-err",
          }),
        ]),
        slider.Description({}, "Pick a valid number"),
        slider.ErrorMessage({}, "Value out of range"),
      ]);
    });

    const labelEl = root.querySelector("[data-part='Label']") as HTMLElement;
    const thumbEl = root.querySelector("[role='slider']") as HTMLElement;
    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;

    // Label rendered as <span> must NOT have `for` attribute
    expect(labelEl.tagName.toLowerCase()).toBe("span");
    expect(labelEl.hasAttribute("for")).toBe(false);

    // ErrorMessage is not mounted while valid
    expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();

    // ARIA describedby merges FormControl descriptionId + custom ariaDescribedBy
    expect(thumbEl.getAttribute("aria-describedby")).toBe("fc-slider-description custom-desc");
    expect(thumbEl.getAttribute("aria-errormessage")).toBe("custom-err");
    expect(inputEl.getAttribute("aria-describedby")).toBe("fc-slider-description custom-input-desc");
    expect(inputEl.getAttribute("aria-errormessage")).toBe("custom-input-err");

    if (!isSSR) {
      // Transition to invalid -> mounts ErrorMessage and adds its ID to aria-describedby
      validationState("invalid");
      const errEl = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;
      expect(errEl).not.toBeNull();
      expect(errEl.textContent).toBe("Value out of range");
      expect(errEl.getAttribute("data-component")).toBe("Slider");
      expect(errEl.getAttribute("data-part")).toBe("ErrorMessage");
      expect(thumbEl.getAttribute("aria-describedby")).toBe(
        "fc-slider-description fc-slider-error-message custom-desc",
      );
      expect(inputEl.getAttribute("aria-describedby")).toBe(
        "fc-slider-description fc-slider-error-message custom-input-desc",
      );

      // Transition back to valid -> unmounts ErrorMessage
      validationState("valid");
      expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();
      expect(thumbEl.getAttribute("aria-describedby")).toBe("fc-slider-description custom-desc");
    }
  });

  it("should reset slider values on native form reset", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    let instanceRef: SliderInstance | undefined;

    const root = setup(() => {
      const slider = createSlider({ id: "form-slider", defaultValue: 25, step: 5, onChange });
      instanceRef = slider;
      return $form({}, [
        slider.Root({}, [slider.Track({}, [slider.Fill({}), slider.Thumb({ index: 0 }), slider.Input({ index: 0 })])]),
      ]);
    });

    const formEl = root.querySelector("form") as HTMLFormElement;
    const thumbEl = root.querySelector("[role='slider']") as HTMLElement;

    thumbEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([30]);

    formEl.reset();
    expect(instanceRef ? unwrapValue(instanceRef.values) : undefined).toEqual([25]);
    expect(onChange).toHaveBeenLastCalledWith([25]);
  });

  it("should track per-thumb data-dragging and clean up window pointer listeners on unmount mid-drag", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const onChangeEnd = vi.fn();

    const root = setup(() =>
      Slider({
        id: "drag-slider",
        defaultValue: [20, 80],
        onChange,
        onChangeEnd,
      }),
    );

    const rootEl = root.querySelector("#drag-slider") as HTMLElement;
    const trackEl = root.querySelector("[data-part='Track']") as HTMLElement;
    const thumbs = root.querySelectorAll<HTMLElement>("[role='slider']");

    // Mock track geometry (0..100px wide)
    vi.spyOn(trackEl, "getBoundingClientRect").mockReturnValue({
      left: 0,
      right: 100,
      top: 0,
      bottom: 10,
      width: 100,
      height: 10,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    // Start dragging thumb 0
    const downEvent = new PointerEvent("pointerdown", {
      button: 0,
      pointerId: 1,
      clientX: 20,
      clientY: 5,
      bubbles: true,
    });
    thumbs[0]?.dispatchEvent(downEvent);

    expect(rootEl.hasAttribute("data-dragging")).toBe(true);
    expect(thumbs[0]?.hasAttribute("data-dragging")).toBe(true);
    expect(thumbs[1]?.hasAttribute("data-dragging")).toBe(false);

    // Move thumb 0 to 40
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 40, clientY: 5 }));
    expect(thumbs[0]?.getAttribute("aria-valuenow")).toBe("40");

    // End drag
    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 40, clientY: 5 }));
    expect(rootEl.hasAttribute("data-dragging")).toBe(false);
    expect(thumbs[0]?.hasAttribute("data-dragging")).toBe(false);
    expect(onChangeEnd).toHaveBeenCalledWith([40, 80]);

    // Start second drag and unmount mid-drag -> window listeners must be cleaned up
    onChange.mockClear();
    onChangeEnd.mockClear();

    thumbs[1]?.dispatchEvent(
      new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 80, clientY: 5, bubbles: true }),
    );
    expect(thumbs[1]?.hasAttribute("data-dragging")).toBe(true);

    unmount();

    // Events after unmount must NOT invoke onChange or onChangeEnd
    window.dispatchEvent(new PointerEvent("pointermove", { pointerId: 2, clientX: 60, clientY: 5 }));
    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, clientX: 60, clientY: 5 }));
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it("should format aria-valuetext and ValueLabel using getValueLabel and compute per-thumb min/max bounds", () => {
    const root = setup(() =>
      Slider({
        id: "bounds-slider",
        defaultValue: [20, 80],
        minStepsBetweenThumbs: 5,
        step: 2,
        valueLabel: true,
        getValueLabel: ({ values }) => `$${values[0]} - $${values[1]}`,
      }),
    );

    const valueLabelEl = root.querySelector("[data-part='ValueLabel']") as HTMLElement;
    const thumbs = root.querySelectorAll<HTMLElement>("[role='slider']");
    const inputs = root.querySelectorAll<HTMLInputElement>("[data-part='Input']");

    expect(valueLabelEl.textContent).toBe("$20 - $80");
    expect(thumbs[0]?.getAttribute("aria-valuetext")).toBe("$20 - $80");
    expect(inputs[0]?.getAttribute("aria-valuetext")).toBe("$20 - $80");

    // minStepsBetweenThumbs (5) * step (2) = 10
    // Thumb 0: min = 0, max = 80 - 10 = 70
    // Thumb 1: min = 20 + 10 = 30, max = 100
    expect(String(thumbs[0]?.getAttribute("aria-valuemin"))).toBe("0");
    expect(String(thumbs[0]?.getAttribute("aria-valuemax"))).toBe("70");
    expect(String(thumbs[1]?.getAttribute("aria-valuemin"))).toBe("30");
    expect(String(thumbs[1]?.getAttribute("aria-valuemax"))).toBe("100");

    expect(String(inputs[0]?.getAttribute("min"))).toBe("0");
    expect(String(inputs[0]?.getAttribute("max"))).toBe("70");
    expect(String(inputs[1]?.getAttribute("min"))).toBe("30");
    expect(String(inputs[1]?.getAttribute("max"))).toBe("100");
  });

  it("should forward track ref and clear trackElement on unmount", () => {
    if (isSSR) return;

    const userTrackRef = createRef<HTMLDivElement>();
    let instanceRef: SliderInstance | undefined;

    setup(() => {
      const slider = createSlider({ id: "ref-slider", defaultValue: 50 });
      instanceRef = slider;
      return slider.Root({}, [slider.Track({ ref: userTrackRef }, [slider.Fill({}), slider.Thumb({ index: 0 })])]);
    });

    expect(userTrackRef()).not.toBeNull();
    expect(instanceRef?.trackElement()).toBe(userTrackRef());

    unmount();

    expect(userTrackRef()).toBeNull();
    expect(instanceRef?.trackElement()).toBeNull();
  });

  it("should support all-in-one Slider component with dynamic thumb counts via Value<number[]>", () => {
    const val = createValue([20, 80], { hydrate: false });

    const root = setup(() =>
      Slider({
        id: "aio-slider",
        label: "Brightness",
        valueLabel: true,
        value: val as ReactiveValue<number | number[]>,
        description: "Adjust screen brightness",
        labelProps: { className: "custom-label" },
        descriptionProps: { className: "custom-desc" },
      }),
    );

    const rootEl = root.querySelector("#aio-slider") as HTMLElement;
    const labelEl = root.querySelector("label");
    const valueLabelEl = root.querySelector("[data-part='ValueLabel']");
    const descEl = root.querySelector("[data-part='Description']");

    expect(rootEl).not.toBeNull();
    expect(labelEl?.textContent).toBe("Brightness");
    expect(labelEl?.className).toBe("custom-label");
    expect(valueLabelEl?.textContent).toBe("20, 80");
    expect(descEl?.textContent).toBe("Adjust screen brightness");
    expect(descEl?.className).toBe("custom-desc");

    // Automatically renders 2 thumbs & 2 inputs for Value<[20, 80]> without `thumbs: 2`
    expect(root.querySelectorAll("[role='slider']").length).toBe(2);
    expect(root.querySelectorAll("[data-part='Input']").length).toBe(2);

    if (!isSSR) {
      // Dynamically grow to 3 thumbs
      val([10, 50, 90]);
      const threeThumbs = root.querySelectorAll("[role='slider']");
      expect(threeThumbs.length).toBe(3);
      expect(threeThumbs[2]?.getAttribute("aria-valuenow")).toBe("90");
      expect(root.querySelectorAll("[data-part='Input']").length).toBe(3);

      // Dynamically shrink to 1 thumb
      val([42]);
      const oneThumb = root.querySelectorAll("[role='slider']");
      expect(oneThumb.length).toBe(1);
      expect(oneThumb[0]?.getAttribute("aria-valuenow")).toBe("42");
      expect(root.querySelectorAll("[data-part='Input']").length).toBe(1);
    }
  });

  it("should support multi-thumb range slider", () => {
    const root = setup(() =>
      Slider({
        id: "range-slider",
        defaultValue: [20, 80],
        thumbs: 2,
      }),
    );

    const thumbs = root.querySelectorAll("[role='slider']");
    expect(thumbs.length).toBe(2);
    expect(String(thumbs[0]?.getAttribute("aria-valuenow"))).toBe("20");
    expect(String(thumbs[1]?.getAttribute("aria-valuenow"))).toBe("80");
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return; // Axe requires full DOM

    const root = setup(() =>
      Slider({
        id: "axe-slider",
        label: "Contrast",
        description: "Adjust display contrast",
        defaultValue: 50,
      }),
    );

    expect(await axe(root)).toHaveNoViolations();
  });

  it("keeps static controlled values unwrapped for both array and single-number modes", () => {
    let staticArrSlider!: SliderInstance;
    let staticNumSlider!: SliderInstance;
    let uncontrolledSlider!: SliderInstance;
    let writableSlider!: SliderInstance;
    const source = createValue([20, 80]);

    setup(() => {
      staticArrSlider = createSlider({ value: [40] });
      staticNumSlider = createSlider({ value: 40 });
      uncontrolledSlider = createSlider({ defaultValue: [10] });
      writableSlider = createSlider({ value: source as ReactiveValue<number | number[]> });
      return staticArrSlider.Root({}, [staticArrSlider.Track({}, [staticArrSlider.Fill({})])]);
    });

    expect(isValue(staticArrSlider.values)).toBe(false);
    expect(staticArrSlider.values).toEqual([40]);
    expect(isValue(staticNumSlider.values)).toBe(false);
    expect(staticNumSlider.values).toEqual([40]);

    expect(isValue(uncontrolledSlider.values) && uncontrolledSlider.values.isDerived).toBe(true);
    expect(isValue(writableSlider.values) && writableSlider.values.isDerived).toBe(true);
  });
});
