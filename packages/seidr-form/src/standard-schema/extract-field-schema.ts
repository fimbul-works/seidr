import { isArr, isFn, isNum, isObj } from "@fimbul-works/hvat";
import type { FormPath } from "../types.js";
import type { StandardSchemaV1 } from "./types.js";

const isStandardSchemaObject = (value: unknown): value is StandardSchemaV1 =>
  isObj(value) &&
  "~standard" in value &&
  isObj(value["~standard"]) &&
  "validate" in value["~standard"] &&
  isFn(value["~standard"].validate);

const unwrapContainerSchema = (schema: unknown): Record<string, unknown> | undefined => {
  let current = schema;
  for (let i = 0; i < 8 && isObj(current); i++) {
    const rec = current as Record<string, unknown>;
    if ("element" in rec || "item" in rec || "items" in rec || "shape" in rec || "entries" in rec) {
      return rec;
    }
    if ("wrapped" in rec && rec.wrapped) {
      current = rec.wrapped;
      continue;
    }
    if (isFn(rec.unwrap)) {
      current = (rec.unwrap as () => unknown)();
      continue;
    }
    return rec;
  }
  return isObj(current) ? (current as Record<string, unknown>) : undefined;
};

/**
 * Optional tree-shakeable utility that extracts a child Standard Schema from Zod or Valibot
 * object/array containers along `path` for isolated single-field validation.
 *
 * @param {unknown} schema - Root or nested schema
 * @param {FormPath} path - Segment tuple path to extract
 * @returns {StandardSchemaV1 | undefined} Extracted field schema if supported and present
 */
/* @__NO_SIDE_EFFECTS__ */
export const extractFieldSchema = (schema: unknown, path: FormPath): StandardSchemaV1 | undefined => {
  let current: unknown = schema;
  for (const segment of path) {
    const container = unwrapContainerSchema(current);
    if (!container) {
      return undefined;
    }
    if (isNum(segment)) {
      if ("element" in container) {
        current = container.element;
        continue;
      }
      if ("item" in container) {
        current = container.item;
        continue;
      }
      if (isArr(container.items)) {
        current = container.items[segment];
        continue;
      }
      return undefined;
    }
    const shape = isObj(container.shape)
      ? (container.shape as Record<string, unknown>)
      : isObj(container.entries)
        ? (container.entries as Record<string, unknown>)
        : undefined;
    if (!shape) {
      return undefined;
    }
    current = shape[segment];
  }
  return isStandardSchemaObject(current) ? current : undefined;
};
