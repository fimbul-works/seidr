import { afterEach, describe, expect, it } from "vitest";
import {
  FOCUSABLE_ELEMENT_SELECTOR,
  getAllTabbableIn,
  hasFocusWithin,
  isElementVisible,
  isFocusable,
  isTabbable,
  TABBABLE_ELEMENT_SELECTOR,
} from "./tabbable.js";

describe("tabbable utilities", () => {
  const containers: HTMLElement[] = [];

  function mount(html: string): HTMLElement {
    const div = document.createElement("div");
    div.innerHTML = html;
    document.body.appendChild(div);
    containers.push(div);
    return div;
  }

  afterEach(() => {
    for (const el of containers.splice(0)) {
      el.remove();
    }
  });

  describe("selectors", () => {
    it("applies :not([hidden]) to every selector in FOCUSABLE_ELEMENT_SELECTOR without duplicate [tabindex]", () => {
      const parts = FOCUSABLE_ELEMENT_SELECTOR.split(",");
      expect(parts.length).toBe(13);
      for (const part of parts) {
        expect(part.endsWith(":not([hidden])")).toBe(true);
      }

      const root = mount(`
        <div contenteditable="true" hidden id="hidden-editable"></div>
        <div contenteditable="true" id="visible-editable"></div>
        <button disabled tabindex="0" id="disabled-btn">Disabled</button>
      `);

      const matches = Array.from(root.querySelectorAll(FOCUSABLE_ELEMENT_SELECTOR)).map((el) => el.id);
      expect(matches).toEqual(["visible-editable"]);
    });

    it('applies :not([hidden]):not([tabindex="-1"]) to every selector in TABBABLE_ELEMENT_SELECTOR', () => {
      const parts = TABBABLE_ELEMENT_SELECTOR.split(",");
      expect(parts.length).toBe(13);
      for (const part of parts) {
        expect(part.endsWith(':not([hidden]):not([tabindex="-1"])')).toBe(true);
      }

      const root = mount(`
        <div contenteditable="true" hidden id="ce-hidden"></div>
        <div contenteditable="true" tabindex="-1" id="ce-neg"></div>
        <div contenteditable="true" id="ce-ok"></div>
        <button tabindex="-1" id="btn-neg">No tab</button>
        <button id="btn-ok">Tab</button>
      `);

      const matches = Array.from(root.querySelectorAll(TABBABLE_ELEMENT_SELECTOR)).map((el) => el.id);
      expect(matches).toEqual(["ce-ok", "btn-ok"]);
    });
  });

  describe("isFocusable & isTabbable", () => {
    it("distinguishes focusable vs tabbable elements and visibility", () => {
      const root = mount(`
        <input id="input-ok" />
        <input id="input-hidden" hidden />
        <input id="input-disabled" disabled />
        <input id="input-neg" tabindex="-1" />
        <div id="div-display-none" style="display: none" tabindex="0"></div>
        <div id="div-vis-hidden" style="visibility: hidden" tabindex="0"></div>
        <a href="#top" id="link-ok">Link</a>
      `);

      expect(isFocusable(root.querySelector("#input-ok")!)).toBe(true);
      expect(isTabbable(root.querySelector("#input-ok")!)).toBe(true);

      expect(isFocusable(root.querySelector("#input-hidden")!)).toBe(false);
      expect(isFocusable(root.querySelector("#input-disabled")!)).toBe(false);

      expect(isFocusable(root.querySelector("#input-neg")!)).toBe(true);
      expect(isTabbable(root.querySelector("#input-neg")!)).toBe(false);

      expect(isFocusable(root.querySelector("#div-display-none")!)).toBe(false);
      expect(isFocusable(root.querySelector("#div-vis-hidden")!)).toBe(false);
      expect(isTabbable(root.querySelector("#link-ok")!)).toBe(true);
    });

    it("checks closed <details> visibility except <summary>", () => {
      const root = mount(`
        <details id="det">
          <summary id="sum">Toggle</summary>
          <button id="inner-btn">Inner</button>
        </details>
      `);

      const innerBtn = root.querySelector("#inner-btn")!;
      const summary = root.querySelector("#sum")!;
      expect(isElementVisible(summary)).toBe(true);
      expect(isElementVisible(innerBtn)).toBe(false);

      root.querySelector("#det")!.setAttribute("open", "");
      expect(isElementVisible(innerBtn)).toBe(true);
    });
  });

  describe("getAllTabbableIn", () => {
    it("collects tabbable descendants and optionally includes container", () => {
      const root = mount(`
        <button id="btn-1">One</button>
        <button id="btn-neg" tabindex="-1">Neg</button>
        <input id="input-1" />
        <button id="btn-disabled" disabled>Disabled</button>
        <a href="#x" id="link-1">Link</a>
      `);
      root.tabIndex = 0;
      root.id = "container";

      expect(getAllTabbableIn(root, false).map((el) => el.id)).toEqual(["btn-1", "input-1", "link-1"]);
      expect(getAllTabbableIn(root, true).map((el) => el.id)).toEqual(["container", "btn-1", "input-1", "link-1"]);
    });

    it("expands multiple iframes without skipping subsequent elements", () => {
      const root = mount(`
        <button id="before">Before</button>
        <iframe id="frame-empty"></iframe>
        <button id="middle">Middle</button>
        <iframe id="frame-two"></iframe>
        <button id="after">After</button>
      `);

      const emptyFrame = root.querySelector<HTMLIFrameElement>("#frame-empty")!;
      Object.defineProperty(emptyFrame, "contentDocument", {
        value: document.implementation.createHTMLDocument("empty"),
      });

      const twoFrame = root.querySelector<HTMLIFrameElement>("#frame-two")!;
      const frameDoc = document.implementation.createHTMLDocument("two");
      frameDoc.body.innerHTML = `<button id="f1">F1</button><button id="f2">F2</button>`;
      Object.defineProperty(twoFrame, "contentDocument", {
        value: frameDoc,
      });

      const ids = getAllTabbableIn(root).map((el) => el.id);
      expect(ids).toEqual(["before", "middle", "f1", "f2", "after"]);
    });
  });

  describe("hasFocusWithin", () => {
    it("detects direct focus and aria-activedescendant references", () => {
      const root = mount(`
        <div id="listbox">
          <div id="opt-1">Option 1</div>
          <div id="opt-2">Option 2</div>
        </div>
        <input id="combo" aria-activedescendant="opt-2" />
      `);

      const listbox = root.querySelector<HTMLElement>("#listbox")!;
      const combo = root.querySelector<HTMLInputElement>("#combo")!;

      combo.focus();
      expect(hasFocusWithin(listbox)).toBe(true);
      expect(hasFocusWithin(combo)).toBe(true);

      combo.removeAttribute("aria-activedescendant");
      expect(hasFocusWithin(listbox)).toBe(false);
    });
  });
});
