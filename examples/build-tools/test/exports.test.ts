import { describe, expect, it } from "vitest";

describe("Seidr build entry points", () => {
  it("keeps build tools out of the main entry point", async () => {
    const core = await import("@fimbul-works/seidr");
    expect(core).not.toHaveProperty("seidrVitePlugin");
    expect(core).not.toHaveProperty("transformSource");
  });

  it("exposes the same adapters from the barrel and each subpath", async () => {
    const tools = await import("@fimbul-works/seidr-build-tools");
    expect(tools.default).toBe(tools.seidrUnplugin);
    expect((await import("@fimbul-works/seidr-build-tools/vite")).default).toBe(tools.seidrVitePlugin);
    expect((await import("@fimbul-works/seidr-build-tools/webpack")).default).toBe(tools.seidrWebpackPlugin);
    expect((await import("@fimbul-works/seidr-build-tools/rollup")).default).toBe(tools.seidrRollupPlugin);
    expect((await import("@fimbul-works/seidr-build-tools/rolldown")).default).toBe(tools.seidrRolldownPlugin);
    expect((await import("@fimbul-works/seidr-build-tools/rspack")).default).toBe(tools.seidrRspackPlugin);
    expect((await import("@fimbul-works/seidr-build-tools/esbuild")).default).toBe(tools.seidrEsbuildPlugin);
    expect((await import("@fimbul-works/seidr-build-tools/babel")).default).toBe(tools.seidrBabelPlugin);
  });
});
