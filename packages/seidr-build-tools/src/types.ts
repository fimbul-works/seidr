/**
 * Target execution environment for Seidr builds.
 */
export type SeidrBuildTarget = "browser" | "ssr";

/**
 * Options for Seidr SVG component loader.
 */
export interface SeidrSvgPluginOptions {
  /**
   * Whether to enable automatic SVG component loading.
   * @default true
   */
  enabled?: boolean;
}

/**
 * Options for Seidr build plugins across all supported build tools.
 */
export interface SeidrBuildPluginOptions {
  /**
   * Disable server-side rendering support.
   * When true, strips all SSR tracking and hydration code for maximum client-only size optimization.
   * @default false
   */
  disableSSR?: boolean;

  /**
   * The target environment for the build.
   * @default "browser"
   */
  target?: SeidrBuildTarget;

  /**
   * Filter patterns for files to include.
   */
  include?: string | RegExp | Array<string | RegExp>;

  /**
   * Filter patterns for files to exclude.
   */
  exclude?: string | RegExp | Array<string | RegExp>;

  /**
   * Options for SVG component loader, or false to disable.
   * @default true
   */
  svg?: boolean | SeidrSvgPluginOptions;

  /**
   * Default base URL for routing.
   * Replaces `process.env.SEIDR_BASE_URL`.
   * @example "http://localhost"
   */
  baseURL?: string;
}

export type SeidrVitePluginOptions = SeidrBuildPluginOptions;
export type SeidrRolldownPluginOptions = SeidrBuildPluginOptions;
export type SeidrWebpackPluginOptions = SeidrBuildPluginOptions;
export type SeidrRollupPluginOptions = SeidrBuildPluginOptions;
export type SeidrEsbuildPluginOptions = SeidrBuildPluginOptions;
export type SeidrRspackPluginOptions = SeidrBuildPluginOptions;
export type SeidrBabelPluginOptions = SeidrBuildPluginOptions;

// Each integration is an optional peer. Keep these comments in the emitted
// declarations so importing the barrel only requires the installed hosts.

import type { RspackPluginInstance as RspackPlugin } from "@rspack/core";
import type { Plugin as EsbuildPlugin } from "esbuild";
import type { Plugin as RolldownPlugin } from "rolldown";
import type { Plugin as RollupPlugin } from "rollup";
import type { Plugin as VitePlugin } from "vite";
import type { WebpackPluginInstance as WebpackPlugin } from "webpack";

export interface SeidrBuildAdapters {
  esbuild: (options?: SeidrBuildPluginOptions) => EsbuildPlugin;
  rolldown: (options?: SeidrBuildPluginOptions) => RolldownPlugin;
  rollup: (options?: SeidrBuildPluginOptions) => RollupPlugin;
  rspack: (options?: SeidrBuildPluginOptions) => RspackPlugin;
  vite: (options?: SeidrBuildPluginOptions) => VitePlugin;
  webpack: (options?: SeidrBuildPluginOptions) => WebpackPlugin;
}
