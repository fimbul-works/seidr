import { getAppState } from "@fimbul-works/seidr";
import { afterEach, describe, expect, it } from "vitest";
import {
  isLayerAbove,
  isLayerEventHandled,
  isTopMostLayer,
  markLayerEventHandled,
  registerLayer,
} from "./layer-stack.js";

describe("layer-stack (AppState-backed)", () => {
  afterEach(() => {
    getAppState().deleteData("seidr-ui.layer:stack");
  });

  it("tracks layers in LIFO order and restores topmost on idempotent cleanup", () => {
    const first = document.createElement("div");
    const second = document.createElement("div");
    const third = document.createElement("div");

    expect(isTopMostLayer(first)).toBe(true);
    expect(isTopMostLayer(null)).toBe(false);

    const removeFirst = registerLayer(first);
    expect(isTopMostLayer(first)).toBe(true);

    const removeSecond = registerLayer(second);
    expect(isTopMostLayer(first)).toBe(false);
    expect(isTopMostLayer(second)).toBe(true);

    const removeThird = registerLayer(third);
    expect(isTopMostLayer(second)).toBe(false);
    expect(isTopMostLayer(third)).toBe(true);

    // Calling cleanup twice is a safe no-op
    removeSecond();
    removeSecond();
    expect(isTopMostLayer(third)).toBe(true);

    removeThird();
    expect(isTopMostLayer(first)).toBe(true);

    removeFirst();
    expect(isTopMostLayer(second)).toBe(true);
  });

  it("detects targets inside layers stacked above a given node", () => {
    const parent = document.createElement("div");
    const child = document.createElement("div");
    const childInner = document.createElement("button");
    child.appendChild(childInner);
    const outside = document.createElement("button");

    const removeParent = registerLayer(parent);
    const removeChild = registerLayer(child);

    expect(isLayerAbove(parent, childInner)).toBe(true);
    expect(isLayerAbove(parent, child)).toBe(true);
    expect(isLayerAbove(parent, outside)).toBe(false);
    expect(isLayerAbove(child, parent)).toBe(false);
    expect(isLayerAbove(outside, childInner)).toBe(false);
    expect(isLayerAbove(null, childInner)).toBe(false);

    removeChild();
    expect(isLayerAbove(parent, childInner)).toBe(false);
    removeParent();
  });

  it("marks and checks handled events via WeakSet in AppState", () => {
    const ev1 = new Event("keydown");
    const ev2 = new Event("keydown");

    expect(isLayerEventHandled(ev1)).toBe(false);
    markLayerEventHandled(ev1);
    expect(isLayerEventHandled(ev1)).toBe(true);
    expect(isLayerEventHandled(ev2)).toBe(false);
  });

  it("stores all state in AppState with no cross-AppState leakage", () => {
    const elA = document.createElement("div");
    const elB = document.createElement("div");
    const ev = new Event("pointerdown");

    registerLayer(elA);
    markLayerEventHandled(ev);

    expect(isTopMostLayer(elA)).toBe(true);
    expect(isTopMostLayer(elB)).toBe(false);
    expect(isLayerEventHandled(ev)).toBe(true);

    // Clearing the AppState key resets all layer state cleanly (zero module globals)
    getAppState().deleteData("seidr-ui.layer:stack");

    expect(isTopMostLayer(elB)).toBe(true);
    expect(isLayerEventHandled(ev)).toBe(false);
  });
});
