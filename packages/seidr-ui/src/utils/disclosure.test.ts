import { createValue, isValue, unwrapValue } from "@fimbul-works/seidr";
import { describe, expect, it, vi } from "vitest";
import { createDisclosureState } from "./disclosure.js";

describe("createDisclosureState", () => {
  it("defaults to false in uncontrolled mode with read-only derived isOpen", () => {
    const state = createDisclosureState();
    expect(isValue(state.isOpen)).toBe(true);
    expect(isValue(state.isOpen) && state.isOpen.isDerived).toBe(true);
    expect(unwrapValue(state.isOpen)).toBe(false);

    state.open();
    expect(unwrapValue(state.isOpen)).toBe(true);

    state.close();
    expect(unwrapValue(state.isOpen)).toBe(false);

    state.toggle();
    expect(unwrapValue(state.isOpen)).toBe(true);
  });

  it("supports writable Value<boolean> controlled state exposed as read-only DerivedValue", () => {
    const open = createValue(false);
    const onOpenChange = vi.fn((next: boolean) => open(next));
    const state = createDisclosureState({ open, onOpenChange });

    expect(isValue(state.isOpen)).toBe(true);
    expect(state.isOpen).not.toBe(open);
    expect(isValue(state.isOpen) && state.isOpen.isDerived).toBe(true);

    state.open();
    expect(open()).toBe(true);
    expect(unwrapValue(state.isOpen)).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("allows rejecting writable Value<boolean> updates inside onOpenChange", () => {
    const open = createValue(false);
    const onOpenChange = vi.fn((next: boolean) => {
      if (next) return;
      open(next);
    });
    const state = createDisclosureState({ open, onOpenChange });

    state.open();
    expect(open()).toBe(false);
    expect(unwrapValue(state.isOpen)).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("supports read-only DerivedValue<boolean> without mutating it", () => {
    const source = createValue(false);
    const derived = source.as((v) => v);
    const onOpenChange = vi.fn();
    const state = createDisclosureState({ open: derived, onOpenChange });

    expect(state.isOpen).toBe(derived);
    state.open();
    expect(derived()).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith(true);

    source(true);
    expect(unwrapValue(state.isOpen)).toBe(true);
  });

  it("keeps static boolean controlled state unwrapped without allocating a Value", () => {
    const onOpenChange = vi.fn();
    const state = createDisclosureState({ open: true, onOpenChange });

    expect(state.isOpen).toBe(true);
    expect(isValue(state.isOpen)).toBe(false);
    expect(state.dataset.dataExpanded).toBe("");
    expect(state.dataset.dataClosed).toBeUndefined();

    state.close();
    expect(state.isOpen).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("blocks transitions when disabled", () => {
    const onOpenChange = vi.fn();
    const state = createDisclosureState({ defaultOpen: false, disabled: true, onOpenChange });

    state.open();
    state.toggle();
    state.setIsOpen(true);
    expect(unwrapValue(state.isOpen)).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
