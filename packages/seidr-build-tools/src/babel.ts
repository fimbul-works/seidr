import { isFn } from "@fimbul-works/hvat";
import { transformSource } from "./transform/transform.js";
import type { SeidrBabelPluginOptions } from "./types.js";

/**
 * Seidr Babel plugin.
 * Transforms Seidr isomorphic code, eliminates dead environment branches,
 * and removes orphaned imports during Babel compilation.
 *
 * @param _api - Babel plugin API
 * @param {SeidrBabelPluginOptions} [options={}] - Seidr build plugin options
 * @returns {object} Configured Babel plugin
 */
export function seidrBabelPlugin(_api: unknown, options: SeidrBabelPluginOptions = {}): object {
  const { disableSSR = false, target = "browser", baseURL } = options;

  return {
    name: "babel-plugin-seidr",
    parserOverride(code: string, opts: any, parse: (code: string, opts: any) => any) {
      const filename = opts?.sourceFileName || "source.js";
      let transformedCode = code;

      if (/\.[cm]?[jt]sx?(\?.*)?$/.test(filename)) {
        try {
          const result = transformSource(filename, code, target, disableSSR, baseURL);
          if (result?.code) {
            transformedCode = result.code;
          }
        } catch {
          // Fall back to original code on transform error so Babel produces standard parser error
        }
      }

      if (isFn(parse)) {
        return parse(transformedCode, opts);
      }

      const defaultParser = (opts as any)?.parser;
      if (isFn(defaultParser)) {
        return defaultParser(transformedCode, opts);
      }

      throw new Error("[@fimbul-works/seidr-build-tools/babel] Babel parse function not available in parserOverride.");
    },
  };
}

export default seidrBabelPlugin;
