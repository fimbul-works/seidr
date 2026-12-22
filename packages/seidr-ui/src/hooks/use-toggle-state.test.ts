import { createValue, isValue, unwrapValue } from "@fimbul-works/seidr";
import { describe, expect, it, vi } from "vitest";
import { useToggleState } from "./use-toggle-state.js";

describe("useToggleState", () => {
  it("defaults to false when defaultIsSelected is not provided", () => {
    const state = useToggleState();
    expect(isValue(state.isSelected)).toBe(true);
    expect(isValue(state.isSelected) && state.isSelected.isDerived).toBe(true);
    expect(unwrapValue(state.isSelected)).toBe(false);
  });

  it("can be default selected (uncontrolled)", () => {
    const state = useToggleState({ defaultIsSelected: true });
    expect(unwrapValue(state.isSelected)).toBe(true);
  });

  it("can be controlled", () => {
    const isSelected = createValue(true);
    const onChange = vi.fn((next: boolean) => isSelected(next));
    const state = useToggleState({
      isSelected,
      onSelectedChange: onChange,
    });

    expect(isValue(state.isSelected)).toBe(true);
    expect(state.isSelected).not.toBe(isSelected);
    expect(isValue(state.isSelected) && state.isSelected.isDerived).toBe(true);
    expect(unwrapValue(state.isSelected)).toBe(true);
    state.toggle();
    expect(unwrapValue(state.isSelected)).toBe(false);
    expect(isSelected()).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("updates selected state with setIsSelected", () => {
    const state = useToggleState({ defaultIsSelected: false });
    state.setIsSelected(true);
    expect(unwrapValue(state.isSelected)).toBe(true);

    state.setIsSelected(false);
    expect(unwrapValue(state.isSelected)).toBe(false);
  });

  it("does not update when isReadOnly is true", () => {
    const state = useToggleState({ defaultIsSelected: false, isReadOnly: true });
    state.setIsSelected(true);
    expect(unwrapValue(state.isSelected)).toBe(false);

    state.toggle();
    expect(unwrapValue(state.isSelected)).toBe(false);
  });

  it("does not update when isDisabled is true", () => {
    const state = useToggleState({ defaultIsSelected: false, isDisabled: true });
    state.setIsSelected(true);
    expect(unwrapValue(state.isSelected)).toBe(false);

    state.toggle();
    expect(unwrapValue(state.isSelected)).toBe(false);
  });

  it("toggles selected state", () => {
    const state = useToggleState({ defaultIsSelected: false });
    state.toggle();
    expect(unwrapValue(state.isSelected)).toBe(true);

    state.toggle();
    expect(unwrapValue(state.isSelected)).toBe(false);
  });

  it("supports read-only DerivedValue controlled state without mutating it", () => {
    const source = createValue(false);
    const derived = source.as((v) => v);
    const onSelectedChange = vi.fn();

    const state = useToggleState({
      isSelected: derived,
      onSelectedChange,
    });

    expect(state.isSelected).toBe(derived);
    expect(unwrapValue(state.isSelected)).toBe(false);
    state.toggle();
    expect(derived()).toBe(false);
    expect(unwrapValue(state.isSelected)).toBe(false);
    expect(onSelectedChange).toHaveBeenCalledWith(true);

    source(true);
    expect(unwrapValue(state.isSelected)).toBe(true);
  });

  it("supports static boolean controlled state without allocating a Value", () => {
    const onSelectedChange = vi.fn();
    const state = useToggleState({
      isSelected: true,
      onSelectedChange,
    });

    expect(state.isSelected).toBe(true);
    expect(isValue(state.isSelected)).toBe(false);
    expect(unwrapValue(state.isSelected)).toBe(true);
    state.toggle();
    expect(unwrapValue(state.isSelected)).toBe(true);
    expect(onSelectedChange).toHaveBeenCalledWith(false);
  });
});
