import { createValue, isValue, unwrapValue } from "@fimbul-works/seidr";
import { describe, expect, it } from "vitest";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProp, extractARIAProps } from "./aria.js";

describe("extractARIAProps", () => {
  it("returns a tuple with extracted aria props and clean rest props", () => {
    const props = {
      id: "input-1",
      className: "field",
      "aria-label": "User Name",
      "aria-describedby": "help-1",
      dataCustom: "value",
    };

    const [aria, rest] = extractARIAProps(props);

    expect(aria.ariaLabel).toBe("User Name");
    expect(aria.ariaDescribedBy).toBe("help-1");
    expect(aria.ariaLabelledBy).toBeUndefined();
    expect(aria.ariaErrorMessage).toBeUndefined();

    // Rest props must NOT contain any aria keys
    expect(rest).toEqual({
      id: "input-1",
      className: "field",
      dataCustom: "value",
    });
    expect((rest as Record<string, unknown>)["aria-label"]).toBeUndefined();
    expect((rest as Record<string, unknown>)["aria-describedby"]).toBeUndefined();
  });

  it("handles camelCase and lowercase casing variations", () => {
    const props = {
      ariaLabel: "Camel Label",
      ariaLabelledBy: "id-by-camel",
      ariaDescribedby: "id-desc-lower",
      ariaErrorMessage: "err-camel",
      otherProp: 42,
    };

    const [aria, rest] = extractARIAProps(props);

    expect(aria.ariaLabel).toBe("Camel Label");
    expect(aria.ariaLabelledBy).toBe("id-by-camel");
    expect(aria.ariaDescribedBy).toBe("id-desc-lower");
    expect(aria.ariaErrorMessage).toBe("err-camel");

    expect(rest).toEqual({ otherProp: 42 });
  });

  it("prioritizes kebab-case over camelCase and lowercase", () => {
    const props = {
      "aria-labelledby": "kebab-id",
      ariaLabelledBy: "camel-id",
      ariaLabelledby: "lower-id",
    };

    const [aria, rest] = extractARIAProps(props);
    expect(aria.ariaLabelledBy).toBe("kebab-id");
    expect(Object.keys(rest)).toHaveLength(0);
  });

  it("supports null ARIA values", () => {
    const props = {
      "aria-label": null as string | null,
      ariaDescribedBy: createValue<string | null>(null),
    };

    const [aria, rest] = extractARIAProps(props);
    expect(aria.ariaLabel).toBeNull();
    expect(unwrapValue(aria.ariaDescribedBy)).toBeNull();
    expect(Object.keys(rest)).toHaveLength(0);
  });
});

describe("extractARIAProp", () => {
  it("extracts the first present key in order and strips all specified keys from rest", () => {
    const props = {
      id: "nav-1",
      "aria-current": undefined,
      ariaCurrent: "page",
      dataActive: "true",
    };

    const [ariaCurrent, rest] = extractARIAProp(props, ["aria-current", "ariaCurrent"]);
    expect(ariaCurrent).toBe("page");
    expect(rest).toEqual({ id: "nav-1", dataActive: "true" });
    expect("aria-current" in rest).toBe(false);
    expect("ariaCurrent" in rest).toBe(false);
  });

  it("prioritizes earlier keys including explicit null", () => {
    const [kebabFirst, rest1] = extractARIAProp({ "aria-current": "step", ariaCurrent: "page" }, [
      "aria-current",
      "ariaCurrent",
    ]);
    expect(kebabFirst).toBe("step");
    expect(rest1).toEqual({});

    const [explicitNull, rest2] = extractARIAProp({ "aria-busy": null, ariaBusy: "true" }, ["aria-busy", "ariaBusy"]);
    expect(explicitNull).toBeNull();
    expect(rest2).toEqual({});
  });

  it("returns undefined and preserves rest when no matching key is present", () => {
    const busyVal = createValue<string | undefined>("true");
    const [val, rest] = extractARIAProp({ id: "btn", ariaBusy: busyVal }, ["aria-label", "ariaLabel"]);
    expect(val).toBeUndefined();
    expect(rest).toEqual({ id: "btn", ariaBusy: busyVal });
  });
});

describe("combineARIALabelledBy", () => {
  it("returns static internalLabelId when no custom labelledBy or label is provided", () => {
    const combined = combineARIALabelledBy({
      internalLabelId: "form-label-id",
    });

    expect(isValue(combined)).toBe(false);
    expect(combined).toBe("form-label-id");
    expect(unwrapValue(combined)).toBe("form-label-id");
  });

  it("combines static user ariaLabelledBy and internalLabelId without allocating observables", () => {
    const combined = combineARIALabelledBy({
      ariaLabelledBy: "custom-id",
      internalLabelId: "form-label-id",
    });

    expect(isValue(combined)).toBe(false);
    expect(combined).toBe("custom-id form-label-id");
  });

  it("includes fieldId when both custom ariaLabelledBy and explicit ariaLabel are provided", () => {
    const combined = combineARIALabelledBy({
      ariaLabelledBy: "custom-id",
      ariaLabel: "Self Label",
      internalLabelId: "form-label-id",
      fieldId: "my-input",
    });

    expect(isValue(combined)).toBe(false);
    expect(combined).toBe("custom-id form-label-id my-input");
  });

  it("includes fieldId when both internalLabelId and explicit ariaLabel are provided", () => {
    const combined = combineARIALabelledBy({
      ariaLabel: "Minimum price",
      internalLabelId: "slider-label-id",
      fieldId: "thumb-0",
    });

    expect(isValue(combined)).toBe(false);
    expect(combined).toBe("slider-label-id thumb-0");
  });

  it("reactively updates when observable inputs mutate", () => {
    const customLabelledBy = createValue<string | undefined>("initial-custom");
    const internalLabel = createValue<string | undefined>("label-1");

    const combined = combineARIALabelledBy({
      ariaLabelledBy: customLabelledBy,
      internalLabelId: internalLabel,
    });

    expect(isValue(combined)).toBe(true);
    expect(unwrapValue(combined)).toBe("initial-custom label-1");

    customLabelledBy(undefined);
    expect(unwrapValue(combined)).toBe("label-1");

    internalLabel(undefined);
    expect(unwrapValue(combined)).toBeUndefined();
  });
});

describe("combineARIADescribedBy", () => {
  it("combines static internalDescribedBy with user-provided ariaDescribedBy without observables", () => {
    const combined = combineARIADescribedBy({
      internalDescribedBy: "desc-1 err-1",
      ariaDescribedBy: "user-desc",
    });

    expect(isValue(combined)).toBe(false);
    expect(combined).toBe("desc-1 err-1 user-desc");
  });

  it("handles undefined and null static sources cleanly", () => {
    const combined = combineARIADescribedBy({
      internalDescribedBy: undefined,
      ariaDescribedBy: null,
    });

    expect(isValue(combined)).toBe(false);
    expect(combined).toBeUndefined();
  });

  it("reactively tracks reactive values", () => {
    const internal = createValue<string | undefined>("internal-desc");
    const user = createValue<string | undefined>(undefined);

    const combined = combineARIADescribedBy({
      internalDescribedBy: internal,
      ariaDescribedBy: user,
    });

    expect(isValue(combined)).toBe(true);
    expect(unwrapValue(combined)).toBe("internal-desc");

    user("custom-desc");
    expect(unwrapValue(combined)).toBe("internal-desc custom-desc");
  });
});
