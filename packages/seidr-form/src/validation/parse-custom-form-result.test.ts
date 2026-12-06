import { describe, expect, it } from "vitest";
import { parseCustomFormResult } from "./parse-custom-form-result.js";

describe("parseCustomFormResult", () => {
  it("returns an empty outcome for nullish or non-object inputs", () => {
    const res = parseCustomFormResult(undefined);
    expect(res.errors.size).toBe(0);
    expect(res.warnings.size).toBe(0);
    expect(res.rootError).toBeUndefined();
    expect(res.hasCoercedOutput).toBe(false);
  });

  it("parses structured FormValidationResult objects", () => {
    const res = parseCustomFormResult({
      errors: { "items[0].name": ["Required", "Too short"] },
      warnings: { password: "Weak" },
      rootError: "Form failed",
      values: { count: 42 },
    });

    expect(res.errors.get("items.0.name")).toEqual(["Required", "Too short"]);
    expect(res.warnings.get("password")).toEqual(["Weak"]);
    expect(res.rootError).toBe("Form failed");
    expect(res.hasCoercedOutput).toBe(true);
    expect(res.output).toEqual({ count: 42 });
  });

  it("parses flat path-to-message maps including root keys", () => {
    const res = parseCustomFormResult({
      _root: "Top error",
      "user[email]": "Invalid",
      ignored: "",
    });

    expect(res.rootError).toBe("Top error");
    expect(res.errors.get("user.email")).toEqual(["Invalid"]);
    expect(res.errors.has("ignored")).toBe(false);
  });
});
