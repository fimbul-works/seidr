import { afterEach, expect, it } from "vitest";
import { layoutElement } from "../test/layout.js";
import { createOverlay } from "./create-overrlay.js";

afterEach(() => {
  document.body.replaceChildren();
});

it("mounts an inert snapshot at the source rectangle and removes duplicate IDs from the clone", () => {
  const source = layoutElement(50, 25, 100, 40);
  source.id = "source";
  const child = document.createElement("span");
  child.id = "child";
  child.textContent = "Preview";
  source.append(child);
  document.body.append(source);

  const overlay = createOverlay({ source });
  expect(overlay.parentElement).toBe(document.body);
  expect(overlay.inert).toBe(true);
  expect(overlay.getAttribute("aria-hidden")).toBe("true");
  expect(overlay.style.position).toBe("fixed");
  expect(overlay.style.pointerEvents).toBe("none");
  expect([overlay.style.left, overlay.style.top, overlay.style.width]).toEqual(["50px", "25px", "100px"]);
  expect(overlay.textContent).toBe("Preview");
  expect(overlay.querySelectorAll("[id]")).toHaveLength(0);
  expect(document.getElementById("source")).toBe(source);
  expect(document.getElementById("child")).toBe(child);
});

it("mounts a custom preview and propagates render errors before attaching an overlay", () => {
  const source = layoutElement(0, 0, 20, 20);
  const preview = document.createElement("span");
  const error = new Error("render failed");
  expect(() =>
    createOverlay({
      source,
      render: () => {
        throw error;
      },
    }),
  ).toThrow(error);
  expect(document.querySelector("[data-drag-overlay]")).toBeNull();

  const overlay = createOverlay({ source, render: () => preview });
  expect(overlay.firstElementChild).toBe(preview);
});
