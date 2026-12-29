import { unplugin } from "./unplugin.js";

/**
 * Seidr Vite plugin.
 */
export const seidrVitePlugin: typeof unplugin.vite = unplugin.vite;
export default seidrVitePlugin;
export type { SeidrVitePluginOptions } from "./types.js";
