import { isArr, isClass, isObj, isStr, isUndef } from "@fimbul-works/hvat";
import { createUnplugin } from "unplugin";
import { isSvgComponent, loadSvgFile } from "./svg.js";
import { transformSource } from "./transform/transform.js";
import type { SeidrBuildAdapters, SeidrBuildPluginOptions } from "./types.js";

/**
 * Creates a module filter based on include/exclude patterns and file extensions.
 *
 * @param {string | RegExp | Array<string | RegExp>} [include] - Include pattern
 * @param {string | RegExp | Array<string | RegExp>} [exclude] - Exclude pattern
 * @returns {(id: string) => boolean} Filter function
 */
function createFilter(
  include?: string | RegExp | Array<string | RegExp>,
  exclude?: string | RegExp | Array<string | RegExp>,
): (id: string) => boolean {
  const matchPattern = (pattern: string | RegExp, id: string): boolean => {
    if (isStr(pattern)) {
      return id.includes(pattern);
    } else if (isClass(pattern, RegExp)) {
      return pattern.test(id);
    } else {
      throw new Error(`Invalid filter: ${String(pattern)}`);
    }
  };

  const matches = (patterns: string | RegExp | Array<string | RegExp> | undefined, id: string): boolean => {
    if (!patterns) return false;

    if (isArr(patterns)) {
      return patterns.some((p) => matchPattern(p, id));
    }

    return matchPattern(patterns, id);
  };

  return (id: string): boolean => {
    if (id.startsWith("\0")) return false;
    if (exclude && matches(exclude, id)) return false;
    if (include && !matches(include, id)) return false;
    return /\.[cm]?[jt]sx?(\?.*)?$/.test(id);
  };
}

/**
 * Official unified Seidr build plugin factory created via unplugin.
 * Provides isomorphic AST pruning, dead-code elimination, and SVG component loading
 * across all supported bundlers: Vite, Webpack, Rollup, Rolldown, Esbuild, Rspack, etc.
 */
export const unplugin: SeidrBuildAdapters = createUnplugin<SeidrBuildPluginOptions | undefined, false>(
  (options: SeidrBuildPluginOptions = {}, _meta) => {
    const { disableSSR = false, target = "browser", include, exclude, svg = true, baseURL } = options;
    const filter = createFilter(include, exclude);
    const isSvgEnabled = svg !== false && (!isObj(svg) || svg.enabled !== false);

    return {
      name: "seidr",
      enforce: "pre",
      loadInclude(id: string) {
        if (!isSvgEnabled) return false;
        return isSvgComponent(id);
      },
      load(id: string) {
        if (!isSvgEnabled) return null;
        return loadSvgFile(id);
      },
      transformInclude(id: string) {
        return filter(id);
      },
      transform(code: string, id: string) {
        if (!filter(id)) return null;

        // Auto-detect target environment when not explicitly configured
        let envTarget = target;
        if (isUndef(options.target)) {
          const isViteSSR = (this as any)?.environment?.config?.consumer === "server" || (this as any)?.ssr;
          if (isViteSSR) {
            envTarget = "ssr";
          }
        }

        return transformSource(id, code, envTarget, disableSSR, baseURL);
      },
      vite: {
        applyToEnvironment(env) {
          return {
            name: "seidr:env",
            load(id: string) {
              if (!isSvgEnabled) return null;
              return loadSvgFile(id);
            },
            transform(code: string, id: string) {
              if (!filter(id)) return null;
              const envTarget = options.target ?? (env.config.consumer === "client" ? "browser" : "ssr");
              return transformSource(id, code, envTarget, disableSSR, baseURL);
            },
          };
        },
      },
    };
  },
);

export const seidrUnplugin = unplugin;
