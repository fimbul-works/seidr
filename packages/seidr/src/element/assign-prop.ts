import { isNull, isNullish, isObj, isStr } from "@fimbul-works/hvat";
import { BOOL_ATTRIBUTES } from "../constants.js";
import { onUnmounted } from "../hooks/index.js";
import { isRef, isValue } from "../observable/type-guards.js";
import { SeidrError } from "../types.js";
import { isServer } from "../util/environment/is-server.js";
import { camelToKebab } from "../util/string.js";
import type { CSSProperties, SeidrElementProps, SeidrElementTagNameMap } from "./types.js";

/**
 * Assigns a property to an element, handling reactive Value bindings.
 *
 * @template {keyof SeidrElementTagNameMap} K - Element tag name type
 * @template {string & PropName<K> & keyof E} P - Property name type
 * @param {E} el - Element to assign properties to
 * @param {P} prop - Property name to assign
 * @param {E[P]} value - Property value (scalar or Seidr)
 * @throws {SeidrError} if `prop` is a `ref` but the `value` is not a valid Ref instance
 */
export const assignProp = <K extends keyof SeidrElementTagNameMap, P extends SeidrElementProps<K> & string>(
  el: SeidrElementTagNameMap[K],
  prop: P | string,
  value: any,
): void => {
  // Helper functions
  const propStartsWith = (prefix: string) => prop.length > prefix.length && prop.startsWith(prefix);
  const matchUpperCasePosition = (position: number) => prop[position] === prop[position].toUpperCase();

  // Handle ref
  if (prop === "ref") {
    if (isNullish(value)) {
      return;
    }

    if (!isRef(value)) {
      throw new SeidrError("Invalid ref");
    }

    if (process.env.NODE_ENV !== "production") {
      if (!isNull(value())) {
        throw new SeidrError("Ref is already bound to an element");
      }
    }
    value(el);
    onUnmounted(() => value(null));
    return;
  }

  // Children are appended as DOM nodes, not assigned as element properties (Element.children is readonly)
  if (prop === "children") {
    return;
  }

  let effectiveProp: string = prop;
  let useAttribute = propStartsWith("aria-") || propStartsWith("data-") || ["form", "value"].includes(prop);

  if (!useAttribute) {
    if (propStartsWith("data") && matchUpperCasePosition(4)) {
      effectiveProp = camelToKebab(prop);
      useAttribute = true;
    } else if (propStartsWith("aria") && matchUpperCasePosition(4)) {
      effectiveProp = `aria-${prop.slice(4).toLowerCase()}`;
      useAttribute = true;
    } else if (prop === "htmlFor") {
      effectiveProp = "for";
      useAttribute = true;
    } else if (prop === "className") {
      effectiveProp = "class";
      useAttribute = true;
    }
  }

  if (prop === "style") {
    if (isValue(value)) {
      value.bind((style) => (el.style = style));
    } else if (isStr(value)) {
      el.style = value;
    } else if (isObj(value)) {
      for (let [styleProp, styleValue] of Object.entries(value)) {
        if (isServer()) {
          styleProp = camelToKebab(styleProp);
        }
        if (styleProp.startsWith("--")) {
          const setCustomProp = (val: any) => {
            if (isNullish(val) || val === "") {
              el.style.removeProperty(styleProp);
            } else {
              el.style.setProperty(styleProp, String(val));
            }
          };
          if (isValue(styleValue)) {
            styleValue.bind(setCustomProp);
          } else {
            setCustomProp(styleValue);
          }
          continue;
        }
        if (isValue(styleValue)) {
          styleValue.bind((val) => ((el.style as CSSProperties)[styleProp as keyof CSSProperties] = val));
        } else {
          (el.style as CSSProperties)[styleProp as keyof CSSProperties] = styleValue;
        }
      }
    }
    return;
  }

  const isBoolProp = BOOL_ATTRIBUTES.has(prop.toLowerCase());

  const applyValue = (target: SeidrElementTagNameMap[K], val: any) => {
    if (isNullish(val) || (isBoolProp && !val)) {
      target.removeAttribute(effectiveProp);
      if (isBoolProp && effectiveProp in target) {
        target[effectiveProp as keyof SeidrElementTagNameMap[K]] = false as any;
      }
      return;
    }

    if (useAttribute || !(effectiveProp in target) || isBoolProp) {
      target.setAttribute(effectiveProp, isBoolProp ? "" : val);
    }

    if (!(useAttribute || !(effectiveProp in target))) {
      try {
        target[effectiveProp as keyof SeidrElementTagNameMap[K]] = val;
      } catch {
        target.setAttribute(effectiveProp, isBoolProp ? "" : String(val));
      }
    }
  };

  if (isValue(value)) {
    value.bind((val) => applyValue(el, val));
  } else {
    applyValue(el, value);
  }
};
