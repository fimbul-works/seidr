import MagicString, { type SourceMap } from "magic-string";
import type { SeidrBuildTarget } from "../types.js";
import { cleanId, replace } from "../util.js";
import { removeOrphanedImports } from "./remove-orphaned-imports.js";
import { clientOnlyReplacements, clientReplace, serverReplace } from "./replacements.js";
import { transformInEnvironment } from "./transform-in-environment.js";

/**
 * Result of the Seidr source code transformation.
 */
export interface SeidrTransformResult {
  code: string;
  map: SourceMap;
}

/**
 * Transforms a source code file by replacing environment-specific code,
 * removing orphaned imports, and applying environment-specific string replacements.
 *
 * @param {string} id - The ID of the source file.
 * @param {string} code - The source code to transform.
 * @param {SeidrBuildTarget} [target="browser"] - The target environment for the build.
 * @param {boolean} [disableSSR=false] - Whether SSR is disabled.
 * @param {string} [baseURL] - The base URL for the build, ie. `"http://example.com"`
 * @returns {SeidrTransformResult} The transformed source code and source map.
 */
export function transformSource(
  id: string,
  code: string,
  target: SeidrBuildTarget = "browser",
  disableSSR = false,
  baseUrl?: string,
): SeidrTransformResult {
  if (target === "ssr" && disableSSR) {
    throw new Error("Cannot build for SSR with SSR disabled");
  }

  const isClient = target === "browser";
  const ms = new MagicString(code);
  const normalizedId = cleanId(id);

  // Transform source for environment (prune inServer / inClient callbacks)
  transformInEnvironment(ms, normalizedId, disableSSR || isClient);

  // Apply environment-specific string replacements
  const replacements: Record<string, string> = disableSSR
    ? clientOnlyReplacements
    : isClient
      ? clientReplace
      : serverReplace;

  // Add SEIDR_BASE_URL to environment variables if provided
  if (baseUrl) {
    replacements["process.env.SEIDR_BASE_URL"] = `"${baseUrl}"`;
  }

  replace(ms, replacements);

  // Remove orphaned imports that are no longer referenced after replacements and pruning
  removeOrphanedImports(ms, normalizedId);

  return {
    code: ms.toString(),
    map: ms.generateMap({ hires: true, source: id }),
  };
}
