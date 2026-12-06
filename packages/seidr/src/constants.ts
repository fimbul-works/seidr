/** Node is an element. */
export const TYPE_ELEMENT = 1;

/** Node is a Text node. */
export const TYPE_TEXT_NODE = 3;

/** Node is a Comment node. */
export const TYPE_COMMENT_NODE = 8;

/** Node is a Document node. */
export const TYPE_DOCUMENT = 9;

/** Seidr component. */
export const TYPE_COMPONENT = 100;

/** Seidr component factory. */
export const TYPE_COMPONENT_FACTORY = 101;

/** Seidr type property. */
export const TYPE_PROP = "$type";

/** Prefix used for marker comments. */
export const SEIDR_COMPONENT_START_PREFIX = "$";

/** Suffix used for marker comments. */
export const SEIDR_COMPONENT_END_PREFIX = "/";

/** Prefix used inside root SSR boundary marker comments (e.g. `<!--$seidr:1-->` / `<!--/seidr:1-->`). */
export const SEIDR_ROOT_MARKER_PREFIX = "seidr:";

/** Comment tag. */
export const TAG_COMMENT = "#comment";

/** Text tag. */
export const TAG_TEXT = "#text";

/** Component tag prefix. */
export const TAG_COMPONENT_PREFIX = "$";

/** Prefix for structure map references to children owned by another component. */
export const TAG_EXTERNAL_REF_PREFIX = "@";

/** Prefix for structure map tuples whose node/component was detached during SSR. */
export const TAG_DETACHED_PREFIX = "~";

/** Hydration data key. */
export const DATA_KEY_HYDRATION_DATA = "seidr.hydration.data";

/** Hydration context key. */
export const DATA_KEY_HYDRATION_CTX = "seidr.hydration.context";

/** Document data key. */
export const DATA_KEY_DOCUMENT = "seidr.document";

/**
 * Data key for whether the current state is for SSR.
 * @internal Used for testing.
 */
export const DATA_KEY_IS_SSR = "seidr.ssr.active";

/** SSR scope data key. */
export const DATA_KEY_SSR_SCOPE = "seidr.ssr.scope";

/** Boolean attributes. */
export const BOOL_ATTRIBUTES = new Set([
  "allowfullscreen",
  "async",
  "autofocus",
  "autoplay",
  "checked",
  "compact",
  "controls",
  "default",
  "defer",
  "disabled",
  "focusable",
  "formnovalidate",
  "hidden",
  "ismap",
  "loop",
  "multiple",
  "muted",
  "nomodule",
  "noresize",
  "noshade",
  "novalidate",
  "open",
  "playsinline",
  "readonly",
  "required",
  "reversed",
  "selected",
  "truespeed",
]);

/** Default base URL for SSR and routing. */
export const SEIDR_BASE_URL =
  (typeof process !== "undefined" ? process.env.SEIDR_BASE_URL : false) || "http://localhost";
