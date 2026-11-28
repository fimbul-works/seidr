import { $, createValue, isObservable } from "@fimbul-works/seidr";
import { describe, expect, it } from "vitest";
import { createDisclosureDataSet, createSelectionDataSet } from "./dataset.js";

describe("createDisclosureDataSet", () => {
  it("returns static dataExpanded and dataClosed without dataDisabled when isDisabled is omitted", () => {
    const open = createDisclosureDataSet(true);
    expect(open).toEqual({ dataExpanded: "", dataClosed: undefined });
    expect("dataDisabled" in open).toBe(false);
    expect(isObservable(open.dataExpanded)).toBe(false);
    expect(isObservable(open.dataClosed)).toBe(false);

    const closed = createDisclosureDataSet(false);
    expect(closed).toEqual({ dataExpanded: undefined, dataClosed: "" });
    expect("dataDisabled" in closed).toBe(false);
  });

  it("includes dataDisabled when isDisabled is provided statically", () => {
    const enabled = createDisclosureDataSet(false, false);
    expect(enabled).toEqual({
      dataExpanded: undefined,
      dataClosed: "",
      dataDisabled: undefined,
    });
    expect("dataDisabled" in enabled).toBe(true);
    expect(isObservable(enabled.dataDisabled)).toBe(false);

    const disabled = createDisclosureDataSet(true, true);
    expect(disabled).toEqual({
      dataExpanded: "",
      dataClosed: undefined,
      dataDisabled: "",
    });
  });

  it("updates DOM attributes reactively when given observable values", () => {
    const isOpen = createValue(false);
    const isDisabled = createValue(false);
    const dataset = createDisclosureDataSet(isOpen, isDisabled);

    expect(isObservable(dataset.dataExpanded)).toBe(true);
    expect(isObservable(dataset.dataClosed)).toBe(true);
    expect(isObservable(dataset.dataDisabled)).toBe(true);

    const el = $("div", dataset);
    expect(el.hasAttribute("data-expanded")).toBe(false);
    expect(el.getAttribute("data-closed")).toBe("");
    expect(el.hasAttribute("data-disabled")).toBe(false);

    isOpen(true);
    isDisabled(true);
    expect(el.getAttribute("data-expanded")).toBe("");
    expect(el.hasAttribute("data-closed")).toBe(false);
    expect(el.getAttribute("data-disabled")).toBe("");

    isOpen(false);
    expect(el.hasAttribute("data-expanded")).toBe(false);
    expect(el.getAttribute("data-closed")).toBe("");
  });
});

describe("createSelectionDataSet", () => {
  it("returns only fields whose options were provided", () => {
    const empty = createSelectionDataSet({});
    expect(empty).toEqual({});
    expect("dataSelected" in empty).toBe(false);
    expect("dataHighlighted" in empty).toBe(false);
    expect("dataDisabled" in empty).toBe(false);

    const partial = createSelectionDataSet({ isSelected: true, isDisabled: false });
    expect(partial).toEqual({ dataSelected: "", dataDisabled: undefined });
    expect("dataHighlighted" in partial).toBe(false);
    expect(isObservable(partial.dataSelected)).toBe(false);
  });

  it("binds reactive selection states to DOM attributes", () => {
    const isSelected = createValue(false);
    const isHighlighted = createValue(true);
    const dataset = createSelectionDataSet({ isSelected, isHighlighted });

    const el = $("div", dataset);
    expect(el.hasAttribute("data-selected")).toBe(false);
    expect(el.getAttribute("data-highlighted")).toBe("");
    expect(el.hasAttribute("data-disabled")).toBe(false);

    isSelected(true);
    isHighlighted(false);
    expect(el.getAttribute("data-selected")).toBe("");
    expect(el.hasAttribute("data-highlighted")).toBe(false);
  });
});
