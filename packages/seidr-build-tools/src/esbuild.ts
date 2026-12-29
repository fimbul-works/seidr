import { unplugin } from "./unplugin.js";

/**
 * Seidr Esbuild plugin.
 */
export const seidrEsbuildPlugin: typeof unplugin.esbuild = unplugin.esbuild;
export default seidrEsbuildPlugin;
export type { SeidrEsbuildPluginOptions } from "./types.js";
