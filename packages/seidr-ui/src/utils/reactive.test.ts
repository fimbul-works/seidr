import { $, createRef, createValue, isObservable } from "@fimbul-works/seidr";
import { describe, expect, it } from "vitest";
import {
  combineReactive,
  deriveId,
  mapReactive,
  orReactive,
  toARIABool,
  toARIABoolStrict,
  toDataAttr,
  toDataAttrInverted,
} from "./reactive.js";

describe("reactive utilities", () => {
  describe("mapReactive", () => {
    it("returns plain transformed value for static inputs without allocating observables", () => {
      const result = mapReactive(5, (n) => n * 2);
      expect(result).toBe(10);
      expect(isObservable(result)).toBe(false);
    });

    it("returns DerivedValue for Value<T> and DerivedValue<T> inputs", () => {
      const count = createValue(2);
      const doubled = mapReactive(count, (n) => n * 2);
      const plusOne = mapReactive(doubled, (n) => n + 1);

      expect(isObservable(doubled)).toBe(true);
      expect(isObservable(plusOne)).toBe(true);
      if (isObservable(doubled) && isObservable(plusOne)) {
        expect(doubled()).toBe(4);
        expect(plusOne()).toBe(5);
        count(7);
        expect(doubled()).toBe(14);
        expect(plusOne()).toBe(15);
      }
    });

    it("tracks Ref<T> inputs reactively", () => {
      const elRef = createRef<HTMLDivElement>();
      const hasEl = mapReactive(elRef, (el) => el !== null);

      expect(isObservable(hasEl)).toBe(true);
      if (isObservable(hasEl)) {
        expect(hasEl()).toBe(false);
        elRef(document.createElement("div"));
        expect(hasEl()).toBe(true);
        elRef(null);
        expect(hasEl()).toBe(false);
      }
    });
  });

  describe("combineReactive", () => {
    it("returns static value when no sources are observable", () => {
      const result = combineReactive(["a", 2, false], () => "a-2");
      expect(result).toBe("a-2");
      expect(isObservable(result)).toBe(false);
    });

    it("tracks single and multiple observable sources including conditional branches", () => {
      const flag = createValue(true);
      const a = createValue("first");
      const b = createValue("second");

      const combined = combineReactive([flag, a, b, "static"], () => (flag() ? a() : b()));
      expect(isObservable(combined)).toBe(true);

      if (isObservable(combined)) {
        expect(combined()).toBe("first");
        flag(false);
        expect(combined()).toBe("second");
        b("updated-second");
        expect(combined()).toBe("updated-second");
      }
    });

    it("tracks Ref combined with Value", () => {
      const ref = createRef<HTMLDivElement>();
      const enabled = createValue(false);
      const ready = combineReactive([ref, enabled], () => Boolean(ref() && enabled()));

      expect(isObservable(ready)).toBe(true);
      if (isObservable(ready)) {
        expect(ready()).toBe(false);
        ref(document.createElement("div"));
        expect(ready()).toBe(false);
        enabled(true);
        expect(ready()).toBe(true);
      }
    });

    it("uses single-parent Value.as() when exactly one source is a Value", () => {
      const count = createValue(2);
      const combined = combineReactive([count, "static"], () => `${count()}-items`);

      expect(isObservable(combined)).toBe(true);
      if (isObservable(combined)) {
        expect(combined.parents).toEqual([count]);
        expect(combined()).toBe("2-items");
        count(5);
        expect(combined()).toBe("5-items");
      }
    });
  });

  describe("deriveId", () => {
    it("keeps static IDs as plain strings", () => {
      const labelId = deriveId("Checkbox-1", "label");
      expect(labelId).toBe("Checkbox-1-label");
      expect(isObservable(labelId)).toBe(false);
    });

    it("derives reactive suffixed IDs when baseId is observable", () => {
      const baseId = createValue("Field-1");
      const inputId = deriveId(baseId, "input");

      expect(isObservable(inputId)).toBe(true);
      if (isObservable(inputId)) {
        expect(inputId()).toBe("Field-1-input");
        baseId("Field-2");
        expect(inputId()).toBe("Field-2-input");
      }
    });
  });

  describe("orReactive", () => {
    it("returns static false when all inputs are static falsy", () => {
      const result = orReactive(false, undefined, false);
      expect(result).toBe(false);
      expect(isObservable(result)).toBe(false);
    });

    it("short-circuits to static true if any static input is true", () => {
      const dynamicFlag = createValue(false);
      const result = orReactive(dynamicFlag, true);
      expect(result).toBe(true);
      expect(isObservable(result)).toBe(false);
    });

    it("derives single and multiple observable booleans", () => {
      const a = createValue(false);
      const b = createValue<boolean | undefined>(undefined);

      const single = orReactive(a, false);
      const multi = orReactive(a, b);

      expect(isObservable(single)).toBe(true);
      expect(isObservable(multi)).toBe(true);

      if (isObservable(single) && isObservable(multi)) {
        expect(single()).toBe(false);
        expect(multi()).toBe(false);

        b(true);
        expect(single()).toBe(false);
        expect(multi()).toBe(true);

        b(false);
        a(true);
        expect(single()).toBe(true);
        expect(multi()).toBe(true);
      }
    });
  });

  describe("data & ARIA boolean helpers", () => {
    it("returns static attribute values for static inputs", () => {
      expect(toDataAttr(true)).toBe("");
      expect(toDataAttr(false)).toBeUndefined();
      expect(toDataAttr(undefined)).toBeUndefined();
      expect(isObservable(toDataAttr(true))).toBe(false);

      expect(toDataAttrInverted(true)).toBeUndefined();
      expect(toDataAttrInverted(false)).toBe("");
      expect(toDataAttrInverted(undefined)).toBe("");
      expect(isObservable(toDataAttrInverted(false))).toBe(false);

      expect(toARIABool(true)).toBe("true");
      expect(toARIABool(false)).toBeUndefined();
      expect(isObservable(toARIABool(true))).toBe(false);

      expect(toARIABoolStrict(true)).toBe("true");
      expect(toARIABoolStrict(false)).toBe("false");
      expect(toARIABoolStrict(undefined)).toBe("false");
      expect(isObservable(toARIABoolStrict(false))).toBe(false);
    });

    it("returns reactive DerivedValues and binds cleanly to DOM elements", () => {
      const disabled = createValue<boolean | undefined>(undefined);
      const expanded = createValue(false);

      const el = $("div", {
        dataDisabled: toDataAttr(disabled),
        dataClosed: toDataAttrInverted(expanded),
        ariaDisabled: toARIABool(disabled),
        ariaExpanded: toARIABoolStrict(expanded),
      });

      expect(el.hasAttribute("data-disabled")).toBe(false);
      expect(el.getAttribute("data-closed")).toBe("");
      expect(el.hasAttribute("aria-disabled")).toBe(false);
      expect(el.getAttribute("aria-expanded")).toBe("false");

      disabled(true);
      expanded(true);

      expect(el.getAttribute("data-disabled")).toBe("");
      expect(el.hasAttribute("data-closed")).toBe(false);
      expect(el.getAttribute("aria-disabled")).toBe("true");
      expect(el.getAttribute("aria-expanded")).toBe("true");
    });
  });
});
