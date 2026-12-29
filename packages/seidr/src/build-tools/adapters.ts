// Each integration is an optional peer. Keep these comments in the emitted
// declarations so importing the barrel only requires the installed hosts.

import type { RspackPluginInstance as RspackPlugin } from "@rspack/core";
import type { Plugin as EsbuildPlugin } from "esbuild";
import type { Plugin as RolldownPlugin } from "rolldown";
import type { Plugin as RollupPlugin } from "rollup";
import type { Plugin as VitePlugin } from "vite";
import type { WebpackPluginInstance as WebpackPlugin } from "webpack";
import type { SeidrBuildPluginOptions } from "./types.js";

export interface SeidrBuildAdapters {
  esbuild: (options?: SeidrBuildPluginOptions) => EsbuildPlugin;
  rolldown: (options?: SeidrBuildPluginOptions) => RolldownPlugin;
  rollup: (options?: SeidrBuildPluginOptions) => RollupPlugin;
  rspack: (options?: SeidrBuildPluginOptions) => RspackPlugin;
  vite: (options?: SeidrBuildPluginOptions) => VitePlugin;
  webpack: (options?: SeidrBuildPluginOptions) => WebpackPlugin;
}
