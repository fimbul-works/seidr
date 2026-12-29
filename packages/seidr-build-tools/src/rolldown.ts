import { unplugin } from "./unplugin.js";

/**
 * Seidr Rolldown plugin.
 */
export const seidrRolldownPlugin: typeof unplugin.rolldown = unplugin.rolldown;
export default seidrRolldownPlugin;
export type { SeidrRolldownPluginOptions } from "./types.js";
