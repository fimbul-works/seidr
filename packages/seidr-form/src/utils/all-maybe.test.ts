import { describe, expect, it } from "vitest";
import { allMaybe } from "./all-maybe.js";

describe("allMaybe", () => {
  it("returns an empty array synchronously for empty inputs", () => {
    expect(allMaybe([])).toEqual([]);
  });

  it("returns a single-item array synchronously when the sole item is sync", () => {
    expect(allMaybe(["ok"])).toEqual(["ok"]);
  });

  it("resolves a single-item promise asynchronously", async () => {
    const result = allMaybe([Promise.resolve("ok")]);
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toEqual(["ok"]);
  });

  it("returns synchronous array when all multi-items are sync", () => {
    expect(allMaybe([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("resolves mixed sync and promise items asynchronously", async () => {
    const result = allMaybe([1, Promise.resolve(2), 3]);
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toEqual([1, 2, 3]);
  });
});
