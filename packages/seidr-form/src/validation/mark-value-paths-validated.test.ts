import { describe, expect, it } from "vitest";
import { markValuePathsValidated } from "./mark-value-paths-validated.js";

describe("markValuePathsValidated", () => {
  it("marks nested plain objects, primitives, and array indices while treating custom instances as leaves", () => {
    const target: Record<string, boolean> = {};
    const createdAt = new Date("2025-01-01T00:00:00Z");

    markValuePathsValidated(
      {
        name: "Ada",
        address: { city: "London" },
        tags: ["math", { label: "logic" }],
        createdAt,
      },
      "",
      target,
    );

    expect(target).toEqual({
      name: true,
      address: true,
      "address.city": true,
      tags: true,
      "tags.0": true,
      "tags.1": true,
      "tags.1.label": true,
      createdAt: true,
    });
  });
});
