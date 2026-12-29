import { describe, expect, it } from "vitest";

describe("Seidr build entry points", () => {
  it("keeps build tools out of the main entry point", async () => {
    const core = await import("@fimbul-works/seidr");
    expect(core).not.toHaveProperty("seidrVitePlugin");
    expect(core).not.toHaveProperty("transformSource");
  });

  it("exposes the same adapters from the barrel and each subpath", async () => {
    const tools = await import("@fimbul-works/seidr/build");
    expect(tools.default).toBe(tools.seidrUnplugin);
    expect((await import("@fimbul-works/seidr/build/vite")).default).toBe(tools.seidrVitePlugin);
    expect((await import("@fimbul-works/seidr/build/webpack")).default).toBe(tools.seidrWebpackPlugin);
    expect((await import("@fimbul-works/seidr/build/rollup")).default).toBe(tools.seidrRollupPlugin);
    expect((await import("@fimbul-works/seidr/build/rolldown")).default).toBe(tools.seidrRolldownPlugin);
    expect((await import("@fimbul-works/seidr/build/rspack")).default).toBe(tools.seidrRspackPlugin);
    expect((await import("@fimbul-works/seidr/build/esbuild")).default).toBe(tools.seidrEsbuildPlugin);
    expect((await import("@fimbul-works/seidr/build/babel")).default).toBe(tools.seidrBabelPlugin);
  });
});
