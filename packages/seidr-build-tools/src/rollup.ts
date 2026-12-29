import { unplugin } from "./unplugin.js";

/**
 * Seidr Rollup plugin.
 */
export const seidrRollupPlugin: typeof unplugin.rollup = unplugin.rollup;
export default seidrRollupPlugin;
export type { SeidrRollupPluginOptions } from "./types.js";
