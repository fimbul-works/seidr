import { unplugin } from "./unplugin.js";

/**
 * Seidr Rspack plugin.
 */
export const seidrRspackPlugin: typeof unplugin.rspack = unplugin.rspack;
export default seidrRspackPlugin;
export type { SeidrRspackPluginOptions } from "./types.js";
