import { describe, expect, it } from "vitest";
import { customSchema } from "./custom-schema.js";

describe("customSchema", () => {
  it("wraps sync and async validators in a Standard Schema v1 object", async () => {
    const syncSchema = customSchema<{ age: number }>((val) =>
      val.age >= 18 ? { value: val } : { issues: [{ message: "Adult required", path: ["age"] }] },
    );
    expect(syncSchema["~standard"].version).toBe(1);
    expect(syncSchema["~standard"].validate({ age: 16 })).toEqual({
      issues: [{ message: "Adult required", path: ["age"] }],
    });
    expect(syncSchema["~standard"].validate({ age: 21 })).toEqual({ value: { age: 21 } });

    const asyncSchema = customSchema<string, number>(async (val) => ({ value: Number(val) }));
    await expect(asyncSchema["~standard"].validate("42")).resolves.toEqual({ value: 42 });
  });
});
