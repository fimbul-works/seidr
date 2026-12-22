import { createValue, isValue } from "@fimbul-works/seidr";
import { describe, expect, it, vi } from "vitest";
import { createControlledValue } from "./controlled.js";

describe("createControlledValue", () => {
  describe("uncontrolled mode (value === undefined)", () => {
    it("allocates internal Value, exposes read-only DerivedValue, and updates via setValue", () => {
      const onChange = vi.fn();
      const ctrl = createControlledValue({
        defaultValue: 10,
        onChange,
      });

      expect(isValue(ctrl.value)).toBe(true);
      if (isValue(ctrl.value)) {
        expect(ctrl.value.isDerived).toBe(true);
      }
      expect(ctrl.get()).toBe(10);

      ctrl.setValue(20);
      expect(ctrl.get()).toBe(20);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(20);

      // Functional updater
      ctrl.setValue((prev) => prev + 5);
      expect(ctrl.get()).toBe(25);
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenLastCalledWith(25);

      // Same value via Object.is should not trigger onChange
      ctrl.setValue(25);
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("respects isBlocked in setValue but bypasses isBlocked in reset", () => {
      let blocked = true;
      const onChange = vi.fn();
      const ctrl = createControlledValue({
        defaultValue: 0,
        onChange,
        isBlocked: () => blocked,
      });

      ctrl.setValue(5);
      expect(ctrl.get()).toBe(0);
      expect(onChange).not.toHaveBeenCalled();

      blocked = false;
      ctrl.setValue(5);
      expect(ctrl.get()).toBe(5);
      expect(onChange).toHaveBeenCalledTimes(1);

      blocked = true;
      ctrl.reset();
      expect(ctrl.get()).toBe(0);
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenLastCalledWith(0);

      ctrl.reset(99);
      expect(ctrl.get()).toBe(99);
      expect(onChange).toHaveBeenCalledTimes(3);
      expect(onChange).toHaveBeenLastCalledWith(99);
    });
  });

  describe("writable Value mode (strict one-way controlled)", () => {
    it("exposes a read-only DerivedValue, never mutates caller Value directly, and supports rejection", () => {
      const external = createValue("a");
      const onChange = vi.fn();
      const ctrl = createControlledValue({
        value: external,
        defaultValue: "default",
        onChange,
      });

      expect(ctrl.value).not.toBe(external);
      expect(isValue(ctrl.value)).toBe(true);
      if (isValue(ctrl.value)) {
        expect(ctrl.value.isDerived).toBe(true);
      }
      expect(ctrl.get()).toBe("a");

      // External update reflects through ctrl.get() without spuriously firing onChange
      external("b");
      expect(ctrl.get()).toBe("b");
      expect(onChange).not.toHaveBeenCalled();

      // setValue does NOT mutate external directly — parent can reject/block the update
      ctrl.setValue("c");
      expect(external()).toBe("b");
      expect(ctrl.get()).toBe("b");
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith("c");

      // No-op if equal to current external value
      ctrl.setValue("b");
      expect(onChange).toHaveBeenCalledTimes(1);

      // reset proposes defaultValue via onChange without mutating external directly
      ctrl.reset();
      expect(external()).toBe("b");
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenLastCalledWith("default");
    });

    it("supports explicit zero-boilerplate two-way binding via onChange: external", () => {
      const external = createValue("a");
      const ctrl = createControlledValue({
        value: external,
        defaultValue: "default",
        onChange: external,
      });

      ctrl.setValue("c");
      expect(external()).toBe("c");
      expect(ctrl.get()).toBe("c");

      ctrl.reset();
      expect(external()).toBe("default");
      expect(ctrl.get()).toBe("default");
    });

    it("respects isBlocked in setValue and bypasses in reset", () => {
      const external = createValue(1);
      const onChange = vi.fn();
      const ctrl = createControlledValue({
        value: external,
        defaultValue: 0,
        onChange,
        isBlocked: () => true,
      });

      ctrl.setValue(2);
      expect(external()).toBe(1);
      expect(onChange).not.toHaveBeenCalled();

      ctrl.reset();
      expect(external()).toBe(1);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(0);
    });
  });

  describe("read-only DerivedValue mode", () => {
    it("exposes DerivedValue without mutating it and calls onChange when proposed value differs", () => {
      const source = createValue(2);
      const derived = source.as((n) => n * 10);
      const onChange = vi.fn();

      const ctrl = createControlledValue({
        value: derived,
        defaultValue: 0,
        onChange,
      });

      expect(ctrl.value).toBe(derived);
      expect(ctrl.get()).toBe(20);

      ctrl.setValue(30);
      // DerivedValue must not be mutated
      expect(ctrl.get()).toBe(20);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(30);

      // Proposing current value does not fire onChange
      ctrl.setValue(20);
      expect(onChange).toHaveBeenCalledTimes(1);

      // Parent mutation reflects through get()
      source(4);
      expect(ctrl.get()).toBe(40);

      // reset proposes defaultValue via onChange without mutating derived
      ctrl.reset();
      expect(ctrl.get()).toBe(40);
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenLastCalledWith(0);
    });

    it("respects isBlocked in setValue and bypasses in reset", () => {
      const source = createValue(5);
      const derived = source.as((n) => n);
      const onChange = vi.fn();

      const ctrl = createControlledValue({
        value: derived,
        defaultValue: 0,
        onChange,
        isBlocked: () => true,
      });

      ctrl.setValue(10);
      expect(onChange).not.toHaveBeenCalled();

      ctrl.reset();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(0);
    });
  });

  describe("static scalar mode", () => {
    it("keeps static value unallocated and fires onChange on setValue and reset", () => {
      const onChange = vi.fn();
      const ctrl = createControlledValue({
        value: false,
        defaultValue: true,
        onChange,
      });

      expect(ctrl.value).toBe(false);
      expect(isValue(ctrl.value)).toBe(false);
      expect(ctrl.get()).toBe(false);

      // Same value does not call onChange
      ctrl.setValue(false);
      expect(onChange).not.toHaveBeenCalled();

      // Different value calls onChange without mutating static value
      ctrl.setValue(true);
      expect(ctrl.get()).toBe(false);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(true);

      // Functional updater receives current static value
      ctrl.setValue((prev) => !prev);
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenLastCalledWith(true);

      // reset proposes defaultValue bypassing isBlocked
      const blockedCtrl = createControlledValue({
        value: "locked",
        defaultValue: "initial",
        onChange,
        isBlocked: () => true,
      });

      blockedCtrl.setValue("next");
      expect(onChange).toHaveBeenCalledTimes(2);

      blockedCtrl.reset();
      expect(onChange).toHaveBeenCalledTimes(3);
      expect(onChange).toHaveBeenLastCalledWith("initial");
    });
  });

  describe("null as a valid controlled value", () => {
    it("treats null as controlled instead of falling back to defaultValue", () => {
      const onChange = vi.fn();
      const ctrl = createControlledValue<string | null>({
        value: null,
        defaultValue: "fallback",
        onChange,
      });

      expect(ctrl.value).toBeNull();
      expect(ctrl.get()).toBeNull();

      ctrl.setValue("a");
      expect(ctrl.get()).toBeNull();
      expect(onChange).toHaveBeenCalledWith("a");
    });
  });
});
