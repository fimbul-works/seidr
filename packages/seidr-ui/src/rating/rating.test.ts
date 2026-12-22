import {
  createComponent,
  createRef,
  createValue,
  isValue,
  mount,
  type SeidrChild,
  unwrapValue,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { ValidationState } from "../form-control/types.js";
import { useDirection } from "../hooks/use-direction.js";
import { createRating, Rating } from "./index.js";

describeDualMode("Rating", ({ getDocument, isSSR }) => {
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

  it("should render default structure, roles, FormControl ARIA linkage, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      Rating({
        id: "test-rating",
        name: "product-score",
        defaultValue: 3,
        label: "Product Rating",
        description: "Choose a score between 1 and 5",
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("role")).toBe("radiogroup");
    expect(rootEl.getAttribute("data-component")).toBe("Rating");
    expect(rootEl.getAttribute("data-orientation")).toBe("horizontal");
    expect(rootEl.getAttribute("aria-orientation")).toBe("horizontal");
    expect(rootEl.getAttribute("aria-labelledby")).toBe("test-rating-label");
    expect(rootEl.getAttribute("aria-describedby")).toBe("test-rating-description");

    const groupEl = root.querySelector("[data-part='Group']") as HTMLElement;
    expect(groupEl).not.toBeNull();
    expect(groupEl.getAttribute("data-component")).toBe("Rating");
    expect(groupEl.getAttribute("style")).toBeNull();

    const label = root.querySelector("[data-part='Label']") as HTMLElement;
    expect(label).not.toBeNull();
    expect(label.id).toBe("test-rating-label");
    expect(label.getAttribute("data-component")).toBe("Rating");
    expect(label.textContent).toBe("Product Rating");

    const desc = root.querySelector("[data-part='Description']") as HTMLElement;
    expect(desc).not.toBeNull();
    expect(desc.id).toBe("test-rating-description");
    expect(desc.getAttribute("data-component")).toBe("Rating");
    expect(desc.textContent).toBe("Choose a score between 1 and 5");

    const items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(5);

    // Initial value is 3: visual fill on items 1, 2, 3; ONLY item 3 has aria-checked="true" & data-checked
    expect(items[0].getAttribute("data-state")).toBe("checked");
    expect(items[1].getAttribute("data-state")).toBe("checked");
    expect(items[2].getAttribute("data-state")).toBe("checked");
    expect(items[3].getAttribute("data-state")).toBe("unchecked");
    expect(items[4].getAttribute("data-state")).toBe("unchecked");

    expect(items[0].getAttribute("data-highlighted")).toBe("");
    expect(items[1].getAttribute("data-highlighted")).toBe("");
    expect(items[2].getAttribute("data-highlighted")).toBe("");
    expect(items[3].getAttribute("data-highlighted")).toBeNull();
    expect(items[4].getAttribute("data-highlighted")).toBeNull();

    expect(items[0].getAttribute("aria-checked")).toBe("false");
    expect(items[1].getAttribute("aria-checked")).toBe("false");
    expect(items[2].getAttribute("aria-checked")).toBe("true");
    expect(items[3].getAttribute("aria-checked")).toBe("false");
    expect(items[4].getAttribute("aria-checked")).toBe("false");

    expect(items[0].getAttribute("data-checked")).toBeNull();
    expect(items[2].getAttribute("data-checked")).toBe("");

    expect(String(items[2].getAttribute("tabindex"))).toBe("0");
    expect(String(items[0].getAttribute("tabindex"))).toBe("-1");
    expect(String(items[3].getAttribute("tabindex"))).toBe("-1");

    const hiddenInput = root.querySelector("input") as HTMLInputElement;
    expect(hiddenInput).not.toBeNull();
    expect(hiddenInput.name).toBe("product-score");
    expect(hiddenInput.value).toBe("3");
    expect(hiddenInput.getAttribute("data-component")).toBe("Rating");
    expect(hiddenInput.getAttribute("data-part")).toBe("HiddenInput");
    expect(hiddenInput.getAttribute("aria-hidden")).toBe("true");
    expect(hiddenInput.hasAttribute("instance")).toBe(false);
  });

  it("wires ariaLabel option onto RatingRoot", () => {
    const root = setup(() =>
      Rating({
        id: "aria-label-rating",
        ariaLabel: "Customer satisfaction",
        defaultValue: 2,
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl.getAttribute("aria-label")).toBe("Customer satisfaction");
    // No Label part mounted -> no dangling aria-labelledby
    expect(rootEl.getAttribute("aria-labelledby")).toBeNull();
  });

  it("supports fine-grained composition via createRating (Tier 2)", () => {
    let ratingInst!: ReturnType<typeof createRating>;

    const root = setup(() => {
      ratingInst = createRating({
        id: "custom-rating",
        max: 3,
        defaultValue: 2,
      });

      return ratingInst.Root({}, [
        ratingInst.Label({}, "Custom Score"),
        ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1, fullIcon: "🔥" })),
        ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2, fullIcon: "🔥" })),
        ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3, fullIcon: "🔥" })),
        ratingInst.HiddenInput(),
      ]);
    });

    const items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(3);
    expect(items[0].getAttribute("data-state")).toBe("checked");
    expect(items[1].getAttribute("data-state")).toBe("checked");
    expect(items[2].getAttribute("data-state")).toBe("unchecked");
    expect(items[0].getAttribute("aria-checked")).toBe("false");
    expect(items[1].getAttribute("aria-checked")).toBe("true");
    expect(items[2].getAttribute("aria-checked")).toBe("false");
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("commits rating value on click", () => {
        const changeSpy = vi.fn();
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          ratingInst = createRating({
            id: "click-rating",
            defaultValue: 1,
            onChange: changeSpy,
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
            ratingInst.Item({ value: 4 }, ratingInst.ItemIndicator({ itemValue: 4 })),
            ratingInst.Item({ value: 5 }, ratingInst.ItemIndicator({ itemValue: 5 })),
            ratingInst.HiddenInput(),
          ]);
        });

        const items = root.querySelectorAll("[data-part='Item']");
        const item4 = items[3] as HTMLElement;

        item4.click();
        expect(unwrapValue(ratingInst.value)).toBe(4);
        expect(changeSpy).toHaveBeenCalledWith(4);
        expect(items[3].getAttribute("data-state")).toBe("checked");
        expect(items[3].getAttribute("aria-checked")).toBe("true");
        expect(items[2].getAttribute("aria-checked")).toBe("false");
        expect(items[4].getAttribute("data-state")).toBe("unchecked");

        const hiddenInput = root.querySelector("input") as HTMLInputElement;
        expect(hiddenInput.value).toBe("4");
      });

      it("supports clearable rating on clicking active item and falls back roving tabIndex to item 1", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          ratingInst = createRating({
            id: "clear-rating",
            defaultValue: 3,
            allowClear: true,
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
          ]);
        });

        const items = root.querySelectorAll("[data-part='Item']");
        const item3 = items[2] as HTMLElement;

        expect(unwrapValue(ratingInst.value)).toBe(3);
        expect(item3.getAttribute("tabindex")).toBe("0");

        // Clicking the currently active rating resets it to 0
        item3.click();
        expect(unwrapValue(ratingInst.value)).toBe(0);
        expect(items[0].getAttribute("data-state")).toBe("unchecked");
        expect(items[1].getAttribute("data-state")).toBe("unchecked");
        expect(items[2].getAttribute("data-state")).toBe("unchecked");
        expect(items[0].getAttribute("aria-checked")).toBe("false");
        expect(items[1].getAttribute("aria-checked")).toBe("false");
        expect(items[2].getAttribute("aria-checked")).toBe("false");
        // Fallback roving tabIndex to item 1 when value is 0
        expect(items[0].getAttribute("tabindex")).toBe("0");
        expect(items[1].getAttribute("tabindex")).toBe("-1");
        expect(items[2].getAttribute("tabindex")).toBe("-1");
      });

      it("previews rating on hover and restores committed value on pointer leave", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          ratingInst = createRating({
            id: "hover-rating",
            defaultValue: 1,
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
          ]);
        });

        const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
        const items = root.querySelectorAll("[data-part='Item']");
        const item3 = items[2] as HTMLElement;

        // Hover over item 3
        item3.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 100 }));
        expect(ratingInst.hoveredValue()).toBe(3);
        expect(items[0].getAttribute("data-highlighted")).toBe("");
        expect(items[1].getAttribute("data-highlighted")).toBe("");
        expect(items[2].getAttribute("data-highlighted")).toBe("");
        // Committed aria-checked stays on item 1 while hovering item 3
        expect(items[0].getAttribute("aria-checked")).toBe("true");
        expect(items[2].getAttribute("aria-checked")).toBe("false");

        // Pointer leaves root container -> restores committed value (1)
        rootEl.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
        expect(ratingInst.hoveredValue()).toBeNull();
        expect(unwrapValue(ratingInst.value)).toBe(1);
        expect(items[0].getAttribute("data-state")).toBe("checked");
        expect(items[0].getAttribute("data-highlighted")).toBe("");
        expect(items[1].getAttribute("data-state")).toBe("unchecked");
        expect(items[1].getAttribute("data-highlighted")).toBeNull();
      });

      it("supports half-star precision, single aria-checked, data-half, and Math.ceil roving tabIndex", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          ratingInst = createRating({
            id: "half-rating",
            defaultValue: 0,
            allowHalf: true,
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
          ]);
        });

        const items = root.querySelectorAll("[data-part='Item']");
        const indicators = root.querySelectorAll("[data-part='ItemIndicator']");
        const item2 = items[1] as HTMLElement;

        vi.spyOn(item2, "getBoundingClientRect").mockReturnValue({
          left: 100,
          right: 200,
          top: 0,
          bottom: 50,
          width: 100,
          height: 50,
          x: 100,
          y: 0,
          toJSON: () => {},
        });

        // Pointer move on left half of item 2 (clientX 120 < 100 + 50)
        item2.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 120 }));
        expect(ratingInst.hoveredValue()).toBe(1.5);
        expect(items[0].getAttribute("data-state")).toBe("checked");
        expect(items[1].getAttribute("data-state")).toBe("half");
        expect(items[1].getAttribute("data-half")).toBe("");
        expect(items[1].getAttribute("data-highlighted")).toBe("");
        expect(indicators[1].getAttribute("data-half")).toBe("");
        expect(indicators[1].getAttribute("data-highlighted")).toBe("");

        // Click commits the half rating (1.5)
        item2.click();
        expect(unwrapValue(ratingInst.value)).toBe(1.5);
        expect(items[1].getAttribute("data-state")).toBe("half");
        expect(items[1].getAttribute("data-half")).toBe("");
        // Only item 2 (Math.ceil(1.5) === 2) has aria-checked="true" and tabindex="0" (no keyboard lockout!)
        expect(items[0].getAttribute("aria-checked")).toBe("false");
        expect(items[1].getAttribute("aria-checked")).toBe("true");
        expect(items[2].getAttribute("aria-checked")).toBe("false");
        expect(items[0].getAttribute("tabindex")).toBe("-1");
        expect(items[1].getAttribute("tabindex")).toBe("0");
        expect(items[2].getAttribute("tabindex")).toBe("-1");
      });

      it("supports horizontal LTR keyboard navigation with arrow keys, Home, End, and moves DOM focus", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          ratingInst = createRating({
            id: "keyboard-rating",
            defaultValue: 2,
            max: 5,
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
            ratingInst.Item({ value: 4 }, ratingInst.ItemIndicator({ itemValue: 4 })),
            ratingInst.Item({ value: 5 }, ratingInst.ItemIndicator({ itemValue: 5 })),
          ]);
        });

        const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
        const items = root.querySelectorAll("[data-part='Item']");

        // ArrowRight increments and moves focus to item 3
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(3);
        expect(getDocument().activeElement).toBe(items[2]);

        // ArrowUp increments and moves focus to item 4
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(4);
        expect(getDocument().activeElement).toBe(items[3]);

        // ArrowLeft decrements and moves focus to item 3
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(3);
        expect(getDocument().activeElement).toBe(items[2]);

        // ArrowDown decrements and moves focus to item 2
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(2);
        expect(getDocument().activeElement).toBe(items[1]);

        // End sets to max (5) and focuses item 5
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(5);
        expect(getDocument().activeElement).toBe(items[4]);

        // Home sets to 0 and focuses item 1
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(0);
        expect(getDocument().activeElement).toBe(items[0]);

        // Space on item 1 commits value 1
        (items[0] as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(1);
      });

      it("supports vertical orientation keyboard navigation (ArrowUp increments, ArrowDown decrements)", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          ratingInst = createRating({
            id: "vertical-rating",
            defaultValue: 2,
            max: 5,
            orientation: "vertical",
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
            ratingInst.Item({ value: 4 }, ratingInst.ItemIndicator({ itemValue: 4 })),
            ratingInst.Item({ value: 5 }, ratingInst.ItemIndicator({ itemValue: 5 })),
          ]);
        });

        const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
        const items = root.querySelectorAll("[data-part='Item']");
        expect(rootEl.getAttribute("aria-orientation")).toBe("vertical");
        expect(rootEl.getAttribute("data-orientation")).toBe("vertical");

        // ArrowUp increments from 2 -> 3 and focuses item 3
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(3);
        expect(getDocument().activeElement).toBe(items[2]);

        // ArrowDown decrements from 3 -> 2 and focuses item 2 (previously broken!)
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(2);
        expect(getDocument().activeElement).toBe(items[1]);

        // ArrowDown again decrements from 2 -> 1 and focuses item 1
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(1);
        expect(getDocument().activeElement).toBe(items[0]);
      });

      it("reverses ArrowLeft/ArrowRight in horizontal RTL direction", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          useDirection("rtl");
          ratingInst = createRating({
            id: "rtl-rating",
            defaultValue: 2,
            max: 5,
            orientation: "horizontal",
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
            ratingInst.Item({ value: 4 }, ratingInst.ItemIndicator({ itemValue: 4 })),
            ratingInst.Item({ value: 5 }, ratingInst.ItemIndicator({ itemValue: 5 })),
          ]);
        });

        const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
        const items = root.querySelectorAll("[data-part='Item']");

        // In RTL horizontal, ArrowLeft increments (2 -> 3)
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(3);
        expect(getDocument().activeElement).toBe(items[2]);

        // In RTL horizontal, ArrowRight decrements (3 -> 2)
        rootEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(unwrapValue(ratingInst.value)).toBe(2);
        expect(getDocument().activeElement).toBe(items[1]);
      });

      it("respects disabled and readOnly states and omits tabIndex when disabled", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          ratingInst = createRating({
            id: "disabled-rating",
            defaultValue: 3,
            disabled: true,
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
          ]);
        });

        const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
        expect(rootEl.getAttribute("data-disabled")).toBe("");
        expect(rootEl.getAttribute("aria-disabled")).toBe("true");

        const items = root.querySelectorAll("[data-part='Item']");
        for (const item of items) {
          expect(item.hasAttribute("tabindex")).toBe(false);
          expect(item.getAttribute("aria-disabled")).toBe("true");
        }

        (items[0] as HTMLElement).click();
        expect(unwrapValue(ratingInst.value)).toBe(3);

        (items[0] as HTMLElement).dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 10 }));
        expect(ratingInst.hoveredValue()).toBeNull();
      });

      it("handles controlled value: 0 without falsy fallback and DerivedValue without crashing", () => {
        // 1. Static scalar value: 0 must NOT fall back to defaultValue
        let zeroInst!: ReturnType<typeof createRating>;
        const zeroChange = vi.fn();
        setup(() => {
          zeroInst = createRating({
            id: "zero-rating",
            value: 0,
            defaultValue: 4,
            onChange: zeroChange,
          });
          return zeroInst.Root({}, [
            zeroInst.Item({ value: 1 }, zeroInst.ItemIndicator({ itemValue: 1 })),
            zeroInst.Item({ value: 2 }, zeroInst.ItemIndicator({ itemValue: 2 })),
          ]);
        });

        expect(unwrapValue(zeroInst.value)).toBe(0);
        zeroInst.setValue(2);
        expect(zeroChange).toHaveBeenCalledWith(2);
        expect(unwrapValue(zeroInst.value)).toBe(0);
        unmount();
        target.remove();

        // 2. Read-only DerivedValue must NOT crash on setValue and must notify onChange
        const backing = createValue(2);
        const derived = backing.as((v) => v);
        const derivedChange = vi.fn((next: number) => backing(next));
        let derivedInst!: ReturnType<typeof createRating>;

        const root = setup(() => {
          derivedInst = createRating({
            id: "derived-rating",
            value: derived,
            onChange: derivedChange,
          });
          return derivedInst.Root({}, [
            derivedInst.Item({ value: 1 }, derivedInst.ItemIndicator({ itemValue: 1 })),
            derivedInst.Item({ value: 2 }, derivedInst.ItemIndicator({ itemValue: 2 })),
            derivedInst.Item({ value: 3 }, derivedInst.ItemIndicator({ itemValue: 3 })),
          ]);
        });

        const items = root.querySelectorAll("[data-part='Item']");
        expect(() => (items[2] as HTMLElement).click()).not.toThrow();
        expect(derivedChange).toHaveBeenCalledWith(3);
        expect(unwrapValue(derivedInst.value)).toBe(3);
      });

      it("delegates ErrorMessage to FormControlErrorMessage (hidden until invalid, linked via aria-describedby)", () => {
        const validationState = createValue<ValidationState | undefined>(undefined);

        const root = setup(() =>
          Rating({
            id: "error-rating",
            label: "Score",
            description: "Pick a rating",
            errorMessage: "Rating is required",
            validationState,
          }),
        );

        const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
        expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();
        expect(rootEl.getAttribute("aria-invalid")).toBeNull();
        expect(rootEl.getAttribute("aria-describedby")).toBe("error-rating-description");

        validationState("invalid");

        const errorEl = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;
        expect(errorEl).not.toBeNull();
        expect(errorEl.getAttribute("data-component")).toBe("Rating");
        expect(errorEl.getAttribute("role")).toBe("alert");
        expect(errorEl.textContent).toBe("Rating is required");
        expect(rootEl.getAttribute("aria-invalid")).toBe("true");
        expect(rootEl.getAttribute("aria-describedby")).toBe("error-rating-description error-rating-error-message");

        validationState("valid");
        expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();
        expect(rootEl.getAttribute("aria-describedby")).toBe("error-rating-description");
      });

      it("supports reactive max in Tier 1 Rating via List", () => {
        const maxVal = createValue(3);

        const root = setup(() =>
          Rating({
            id: "reactive-max-rating",
            max: maxVal,
            defaultValue: 2,
          }),
        );

        expect(root.querySelectorAll("[data-part='Item']").length).toBe(3);

        maxVal(5);
        expect(root.querySelectorAll("[data-part='Item']").length).toBe(5);

        maxVal(2);
        expect(root.querySelectorAll("[data-part='Item']").length).toBe(2);
      });

      it("renders static custom children in RatingItemIndicator without icon override", () => {
        const root = setup(() => {
          const r = createRating({ id: "custom-indicator", defaultValue: 1 });
          return r.Root({}, [
            r.Item({ value: 1 }, r.ItemIndicator({ itemValue: 1 }, "CUSTOM")),
            r.Item({ value: 2 }, r.ItemIndicator({ itemValue: 2 }, "CUSTOM")),
          ]);
        });

        const indicators = root.querySelectorAll("[data-part='ItemIndicator']");
        expect(indicators[0].textContent).toBe("CUSTOM");
        expect(indicators[1].textContent).toBe("CUSTOM");
      });

      it("forwards and clears user refs on RatingRoot and RatingItem", () => {
        const rootUserRef = createRef<HTMLDivElement>();
        const itemUserRef = createRef<HTMLSpanElement>();

        setup(() => {
          const r = createRating({ id: "ref-rating" });
          return r.Root({ ref: rootUserRef }, [r.Item({ value: 1, ref: itemUserRef })]);
        });

        expect(rootUserRef()).toBeInstanceOf(HTMLElement);
        expect(itemUserRef()).toBeInstanceOf(HTMLElement);

        unmount();
        expect(rootUserRef()).toBeNull();
        expect(itemUserRef()).toBeNull();
      });

      it("resets to defaultValue when parent form resets (even when disabled)", () => {
        const disabled = createValue(false);
        let ratingInst!: ReturnType<typeof createRating>;

        const form = getDocument().createElement("form");
        getDocument().body.appendChild(form);

        target = getDocument().createElement("div");
        form.appendChild(target);

        const App = createComponent(() => {
          ratingInst = createRating({
            id: "form-rating",
            defaultValue: 2,
            disabled,
          });

          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
          ]);
        });

        unmount = mount(App, target);

        // Mutate rating to 3, then disable
        ratingInst.setValue(3);
        expect(unwrapValue(ratingInst.value)).toBe(3);
        disabled(true);

        // Dispatch form reset -> controlled.reset() bypasses disabled guard
        form.reset();
        expect(unwrapValue(ratingInst.value)).toBe(2);

        form.remove();
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          Rating({
            id: "axe-rating",
            name: "a11y-score",
            defaultValue: 3.5,
            allowHalf: true,
            label: "Review Rating",
            description: "Star rating accessible to assistive technologies",
            errorMessage: "Please select a rating",
            validationState: "invalid",
          }),
        );

        const results = await axe(root);
        expect(results).toHaveNoViolations();
      });

      it("supports static controlled value with hover preview updating displayValue without mutating value", () => {
        let ratingInst!: ReturnType<typeof createRating>;

        setup(() => {
          ratingInst = createRating({
            id: "static-rating",
            value: 3,
          });
          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
            ratingInst.Item({ value: 4 }, ratingInst.ItemIndicator({ itemValue: 4 })),
            ratingInst.Item({ value: 5 }, ratingInst.ItemIndicator({ itemValue: 5 })),
          ]);
        });

        expect(unwrapValue(ratingInst.value)).toBe(3);
        expect(ratingInst.displayValue()).toBe(3);

        ratingInst.setHoveredValue(5);
        expect(ratingInst.displayValue()).toBe(5);
        expect(unwrapValue(ratingInst.value)).toBe(3);

        ratingInst.setHoveredValue(null);
        expect(ratingInst.displayValue()).toBe(3);
      });

      it("updates displayValue when controlled by a reactive Value<number>", () => {
        let val!: ReturnType<typeof createValue<number>>;
        let ratingInst!: ReturnType<typeof createRating>;

        setup(() => {
          val = createValue(2);
          ratingInst = createRating({
            id: "reactive-rating",
            value: val,
          });
          return ratingInst.Root({}, [
            ratingInst.Item({ value: 1 }, ratingInst.ItemIndicator({ itemValue: 1 })),
            ratingInst.Item({ value: 2 }, ratingInst.ItemIndicator({ itemValue: 2 })),
            ratingInst.Item({ value: 3 }, ratingInst.ItemIndicator({ itemValue: 3 })),
            ratingInst.Item({ value: 4 }, ratingInst.ItemIndicator({ itemValue: 4 })),
          ]);
        });

        expect(ratingInst.displayValue()).toBe(2);

        val(4);
        expect(unwrapValue(ratingInst.value)).toBe(4);
        expect(ratingInst.displayValue()).toBe(4);

        ratingInst.setHoveredValue(1);
        expect(ratingInst.displayValue()).toBe(1);
        expect(unwrapValue(ratingInst.value)).toBe(4);

        ratingInst.setHoveredValue(null);
        expect(ratingInst.displayValue()).toBe(4);
      });
    });
  }

  it("keeps static controlled value unwrapped and wraps uncontrolled/writable as read-only derived", () => {
    let staticInst!: ReturnType<typeof createRating>;
    let uncontrolledInst!: ReturnType<typeof createRating>;
    let writableInst!: ReturnType<typeof createRating>;
    const source = createValue(2);

    setup(() => {
      staticInst = createRating({ value: 3 });
      uncontrolledInst = createRating({ defaultValue: 1 });
      writableInst = createRating({ value: source });
      return staticInst.Root({});
    });

    expect(isValue(staticInst.value)).toBe(false);
    expect(staticInst.value).toBe(3);

    expect(isValue(uncontrolledInst.value) && uncontrolledInst.value.isDerived).toBe(true);
    expect(unwrapValue(uncontrolledInst.value)).toBe(1);

    expect(isValue(writableInst.value) && writableInst.value.isDerived).toBe(true);
    expect(unwrapValue(writableInst.value)).toBe(2);
  });
});
