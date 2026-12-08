import { describe, expect, it } from "vitest";
import { z } from "zod";
import { extractFieldSchema } from "./extract-field-schema.js";

describe("extractFieldSchema", () => {
  it("extracts nested Zod field, optional/nullable, and array item schemas", async () => {
    const schema = z.object({
      user: z.object({
        email: z.string().email("Bad email"),
        nickname: z.string().min(2).optional(),
      }),
      tags: z.array(z.object({ label: z.string().min(1) })),
    });

    const emailSchema = extractFieldSchema(schema, ["user", "email"]);
    expect(emailSchema).toBeDefined();
    expect((await emailSchema!["~standard"].validate("bad")).issues?.length).toBe(1);
    expect((await emailSchema!["~standard"].validate("a@b.co")).issues).toBeUndefined();

    const tagLabelSchema = extractFieldSchema(schema, ["tags", 0, "label"]);
    expect(tagLabelSchema).toBeDefined();
    expect((await tagLabelSchema!["~standard"].validate("")).issues?.length).toBe(1);

    const optSchema = extractFieldSchema(schema, ["user", "nickname"]);
    expect(optSchema).toBeDefined();
    expect((await optSchema!["~standard"].validate(undefined)).issues).toBeUndefined();

    expect(extractFieldSchema(schema, ["user", "missing"])).toBeUndefined();
    expect(extractFieldSchema(null, ["user"])).toBeUndefined();
  });

  it("extracts Valibot-style entries/item/items/wrapped containers", () => {
    const leaf = {
      "~standard": { version: 1 as const, vendor: "mock", validate: (v: unknown) => ({ value: v }) },
    };
    const mockValibot = {
      wrapped: {
        entries: {
          items: { items: [{ entries: { leaf } }] },
        },
      },
    };

    expect(extractFieldSchema(mockValibot, ["items", 0, "leaf"])).toBe(leaf);
    expect(extractFieldSchema({ entries: { arr: { item: leaf } } }, ["arr", 2])).toBe(leaf);
  });
});
