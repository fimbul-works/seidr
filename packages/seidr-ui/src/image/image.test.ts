import { createComponent, createValue, hydrate, mount, type SeidrChild, SeidrError } from "@fimbul-works/seidr";
import { renderToString } from "@fimbul-works/seidr/ssr";
import { describeDualMode, enableClientMode, enableSSRMode } from "@fimbul-works/seidr/testing";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createImage, Image } from "./index.js";

const FALLBACK_TEXT = "AB";
const IMAGE_ALT_TEXT = "Fake Image";
const DELAY = 50;

describeDualMode("Image", ({ getDocument, isSSR }) => {
  let target: HTMLElement | undefined;
  let unmount: (() => void) | undefined;

  afterEach(() => {
    unmount?.();
    unmount = undefined;
    target?.remove();
    target = undefined;
  });

  const setup = (factory: () => SeidrChild) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should render unified Image component with default span tag and status data attribute", () => {
    const component = Image({
      fallback: FALLBACK_TEXT,
    });
    const root = component.nodes.at(0) as HTMLElement;
    expect(root.tagName.toLowerCase()).toBe("span");
    expect(root.getAttribute("data-component")).toBe("Image");
    expect(root.getAttribute("data-part")).toBe("Root");
    expect(root.getAttribute("data-status")).toBe(isSSR ? "idle" : "error");
    expect(root.textContent).toContain(FALLBACK_TEXT);
  });

  it("should support custom tag for unified Image", () => {
    const component = Image({
      as: "div",
      fallback: FALLBACK_TEXT,
    });
    const root = component.nodes.at(0) as HTMLElement;
    expect(root.tagName.toLowerCase()).toBe("div");
  });

  it("should render fallback initially and not the image", () => {
    const component = Image({
      src: "/test.jpg",
      alt: IMAGE_ALT_TEXT,
      fallback: FALLBACK_TEXT,
    });

    const root = component.nodes.at(0) as HTMLElement;
    expect(root.textContent).toContain(FALLBACK_TEXT);
    expect(root.querySelector("img")).toBeNull();
  });

  it("should throw SeidrError when createImage is called outside a component scope", () => {
    expect(() => createImage({ src: "/test.jpg" })).toThrow(SeidrError);
  });

  it("should work with createImage instance factory inside a component scope", () => {
    const container = setup(() => {
      const imgInstance = createImage({ src: "/test.jpg" });
      return imgInstance.Root({}, [imgInstance.Fallback({}, FALLBACK_TEXT), imgInstance.Img({ alt: IMAGE_ALT_TEXT })]);
    });

    const root = container.querySelector("[data-part='Root']") as HTMLElement;
    expect(root.getAttribute("data-component")).toBe("Image");
    expect(root.getAttribute("data-part")).toBe("Root");
    expect(root.textContent).toContain(FALLBACK_TEXT);
    expect(root.querySelector("img")).toBeNull();
  });

  if (!isSSR) {
    describe("Browser image loading lifecycle", () => {
      let originalGlobalImage: typeof window.Image;

      const setMockImage = (Ctor: unknown) => {
        window.Image = Ctor as typeof window.Image;
      };

      beforeAll(() => {
        originalGlobalImage = window.Image;
      });

      afterAll(() => {
        window.Image = originalGlobalImage;
      });

      it("should render the image and remove fallback after successful load", async () => {
        setMockImage(
          class MockImage {
            onload: () => void = () => {};
            onerror: () => void = () => {};
            src = "";

            constructor() {
              setTimeout(() => {
                this.onload();
              }, DELAY);
            }
          },
        );

        const statusChanges: string[] = [];
        const component = Image({
          src: "/test.jpg",
          alt: IMAGE_ALT_TEXT,
          fallback: FALLBACK_TEXT,
          onLoadingStatusChange: (status) => statusChanges.push(status),
        });

        const doc = getDocument();
        const unmount = mount(() => component, doc.body);
        const root = component.nodes.at(0) as HTMLElement;

        // Initially fallback is visible
        expect(root.textContent).toContain(FALLBACK_TEXT);
        expect(root.querySelector("img")).toBeNull();

        // Wait for image to load
        await new Promise((resolve) => setTimeout(resolve, DELAY + 20));

        // After load: image is mounted, fallback is removed
        const imgEl = root.querySelector("img");
        expect(imgEl).not.toBeNull();
        expect(imgEl?.getAttribute("alt")).toBe(IMAGE_ALT_TEXT);
        expect(imgEl?.getAttribute("data-component")).toBe("Image");
        expect(imgEl?.getAttribute("data-part")).toBe("Image");
        expect(root.textContent).not.toContain(FALLBACK_TEXT);
        expect(root.getAttribute("data-status")).toBe("loaded");
        expect(statusChanges).toContain("loading");
        expect(statusChanges).toContain("loaded");

        unmount();
      });

      it("should keep fallback and set status to error on image failure", async () => {
        setMockImage(
          class MockImage {
            onload: () => void = () => {};
            onerror: () => void = () => {};
            src = "";

            constructor() {
              setTimeout(() => {
                this.onerror();
              }, DELAY);
            }
          },
        );

        const component = Image({
          src: "/missing.jpg",
          alt: IMAGE_ALT_TEXT,
          fallback: FALLBACK_TEXT,
        });

        const doc = getDocument();
        const unmount = mount(() => component, doc.body);
        const root = component.nodes.at(0) as HTMLElement;

        await new Promise((resolve) => setTimeout(resolve, DELAY + 20));

        expect(root.querySelector("img")).toBeNull();
        expect(root.textContent).toContain(FALLBACK_TEXT);
        expect(root.getAttribute("data-status")).toBe("error");

        unmount();
      });

      it("should delay fallback rendering when fallbackDelay is set", async () => {
        const component = Image({
          fallbackDelay: DELAY,
          fallback: FALLBACK_TEXT,
        });

        const doc = getDocument();
        const unmount = mount(() => component, doc.body);
        const root = component.nodes.at(0) as HTMLElement;

        // Initially should not render fallback because of delay
        expect(root.textContent).not.toContain(FALLBACK_TEXT);

        // Wait for delay to pass
        await new Promise((resolve) => setTimeout(resolve, DELAY + 20));

        // Now fallback should be visible
        expect(root.textContent).toContain(FALLBACK_TEXT);

        unmount();
      });

      it("should support createImage compound workflow in the browser", async () => {
        setMockImage(
          class MockImage {
            onload: () => void = () => {};
            onerror: () => void = () => {};
            src = "";
            crossOrigin: string | null = null;
            referrerPolicy = "";

            constructor() {
              setTimeout(() => {
                this.onload();
              }, DELAY);
            }
          },
        );

        const container = setup(() => {
          const imgInstance = createImage({
            src: "/compound-test.jpg",
            crossOrigin: "anonymous",
            referrerPolicy: "no-referrer",
          });
          return imgInstance.Root({}, [
            imgInstance.Fallback({}, FALLBACK_TEXT),
            imgInstance.Img({ alt: IMAGE_ALT_TEXT }),
          ]);
        });

        const root = container.querySelector("[data-part='Root']") as HTMLElement;
        expect(root.textContent).toContain(FALLBACK_TEXT);
        expect(root.querySelector("img")).toBeNull();

        await new Promise((resolve) => setTimeout(resolve, DELAY + 20));

        const imgEl = root.querySelector("img");
        expect(imgEl).not.toBeNull();
        expect(imgEl?.getAttribute("src")).toBe("/compound-test.jpg");
        expect(imgEl?.getAttribute("crossorigin")).toBe("anonymous");
        expect(imgEl?.getAttribute("referrerpolicy")).toBe("no-referrer");
        expect(root.textContent).not.toContain(FALLBACK_TEXT);
      });

      it("should forward crossOrigin, referrerPolicy, and imgProps.src in Tier-1 Image", async () => {
        let preloadedCrossOrigin: string | null = null;
        let preloadedReferrerPolicy = "";

        setMockImage(
          class MockImage {
            onload: () => void = () => {};
            onerror: () => void = () => {};
            src = "";
            _crossOrigin: string | null = null;
            _referrerPolicy = "";

            set crossOrigin(val: string | null) {
              this._crossOrigin = val;
              preloadedCrossOrigin = val;
            }
            get crossOrigin() {
              return this._crossOrigin;
            }

            set referrerPolicy(val: string) {
              this._referrerPolicy = val;
              preloadedReferrerPolicy = val;
            }
            get referrerPolicy() {
              return this._referrerPolicy;
            }

            constructor() {
              setTimeout(() => {
                this.onload();
              }, DELAY);
            }
          },
        );

        const component = Image({
          imgProps: { src: "/from-img-props.jpg" },
          alt: IMAGE_ALT_TEXT,
          crossOrigin: "use-credentials",
          referrerPolicy: "origin",
          fallback: FALLBACK_TEXT,
        });

        const doc = getDocument();
        const localUnmount = mount(() => component, doc.body);
        const root = component.nodes.at(0) as HTMLElement;

        expect(preloadedCrossOrigin).toBe("use-credentials");
        expect(preloadedReferrerPolicy).toBe("origin");

        await new Promise((resolve) => setTimeout(resolve, DELAY + 20));

        const imgEl = root.querySelector("img");
        expect(imgEl).not.toBeNull();
        expect(imgEl?.getAttribute("src")).toBe("/from-img-props.jpg");
        expect(imgEl?.getAttribute("crossorigin")).toBe("use-credentials");
        expect(imgEl?.getAttribute("referrerpolicy")).toBe("origin");

        localUnmount();
      });

      it("should transition empty/undefined src to error and not duplicate callbacks for cached images", () => {
        const statuses: string[] = [];
        const emptyComponent = Image({
          src: "   ",
          fallback: FALLBACK_TEXT,
          onLoadingStatusChange: (s) => statuses.push(s),
        });
        const emptyRoot = emptyComponent.nodes.at(0) as HTMLElement;
        expect(emptyRoot.getAttribute("data-status")).toBe("error");
        expect(statuses).toEqual(["error"]);

        setMockImage(
          class CachedMockImage {
            onload: (() => void) | null = null;
            onerror: (() => void) | null = null;
            complete = true;
            naturalWidth = 100;
            src = "";
          },
        );

        const cachedStatuses: string[] = [];
        const cachedComponent = Image({
          src: "/cached.jpg",
          alt: IMAGE_ALT_TEXT,
          fallback: FALLBACK_TEXT,
          onLoadingStatusChange: (s) => cachedStatuses.push(s),
        });
        const cachedRoot = cachedComponent.nodes.at(0) as HTMLElement;
        expect(cachedRoot.getAttribute("data-status")).toBe("loaded");
        expect(cachedRoot.querySelector("img")).not.toBeNull();
        expect(cachedStatuses).toEqual(["loaded"]);
      });

      it("should reset fallbackDelay timer when src changes", async () => {
        setMockImage(
          class SlowMockImage {
            onload: () => void = () => {};
            onerror: () => void = () => {};
            src = "";
          },
        );

        const src = createValue("/first.jpg");
        const container = setup(() =>
          Image({
            src,
            alt: IMAGE_ALT_TEXT,
            fallback: FALLBACK_TEXT,
            fallbackDelay: 60,
          }),
        );

        const root = container.querySelector("[data-part='Root']") as HTMLElement;
        expect(root.textContent).not.toContain(FALLBACK_TEXT);

        // Midway through first delay, change src — should reset the 60ms timer
        await new Promise((resolve) => setTimeout(resolve, 35));
        src("/second.jpg");

        // At 70ms total (past first 60ms, before second 60ms), fallback must STILL be hidden
        await new Promise((resolve) => setTimeout(resolve, 35));
        expect(root.textContent).not.toContain(FALLBACK_TEXT);

        // After second delay completes, fallback appears
        await new Promise((resolve) => setTimeout(resolve, 40));
        expect(root.textContent).toContain(FALLBACK_TEXT);
      });

      it("should pass axe accessibility checks", async () => {
        const component = Image({
          fallback: FALLBACK_TEXT,
          fallbackProps: { "aria-label": "Claus Nuoskanen" },
        });

        const doc = getDocument();
        const unmount = mount(() => component, doc.body);
        const root = component.nodes.at(0) as HTMLElement;

        // @ts-expect-error vitest-axe types
        expect(await axe(root)).toHaveNoViolations();

        unmount();
      });
    });
  }
});

describe("Image SSR Hydration", () => {
  const originalGlobalImage = window.Image;
  let cleanupMode: (() => void) | undefined;
  let container: HTMLElement | undefined;
  let unmountHydrated: (() => void) | undefined;

  afterEach(() => {
    window.Image = originalGlobalImage;
    unmountHydrated?.();
    unmountHydrated = undefined;
    container?.remove();
    container = undefined;
    cleanupMode?.();
    cleanupMode = undefined;
  });

  it("should hydrate cleanly without mismatch warnings when image is synchronously cached on client", async () => {
    cleanupMode = enableSSRMode();
    const App = () =>
      Image({
        src: "/cached-ssr.jpg",
        alt: IMAGE_ALT_TEXT,
        fallback: FALLBACK_TEXT,
      });

    const { html, hydrationData } = await renderToString(App);

    cleanupMode();
    cleanupMode = enableClientMode();

    window.Image = class CachedMockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      complete = true;
      naturalWidth = 100;
      src = "";
    } as unknown as typeof window.Image;

    container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      unmountHydrated = hydrate(App, container, hydrationData);
      expect(warnSpy).not.toHaveBeenCalled();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    }

    const root = container.querySelector("[data-part='Root']") as HTMLElement;
    expect(root.getAttribute("data-status")).toBe("loaded");
    expect(root.querySelector("img")).not.toBeNull();
  });
});
