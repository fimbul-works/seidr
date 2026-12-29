import {
  createComponent,
  createRef,
  createValue,
  isValue,
  mergeValues,
  mount,
  type SeidrChild,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { type Direction, resetDirection, useDirection } from "../hooks/use-direction.js";
import * as popperExports from "./index.js";
import { createPopper, type Placement, Popper } from "./index.js";

describeDualMode("Popper", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
    resetDirection();
  });

  const setup = (factory: () => SeidrChild) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should render default structure and semantic data attributes", () => {
    const root = setup(() => {
      const anchorRef = createRef<HTMLElement>();
      return Popper({
        anchorRef,
        placement: "bottom",
        showArrow: true,
      });
    });

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;
    const arrowEl = root.querySelector("[data-part='Arrow']") as HTMLElement;

    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("data-component")).toBe("Popper");
    expect(rootEl.getAttribute("data-part")).toBe("Root");
    expect(rootEl.getAttribute("data-placement")).toBe("bottom");

    expect(positionerEl).not.toBeNull();
    expect(positionerEl.getAttribute("data-component")).toBe("Popper");
    expect(positionerEl.getAttribute("data-part")).toBe("Positioner");
    expect(positionerEl.hasAttribute("data-popper-positioner")).toBe(true);
    expect(positionerEl.getAttribute("data-placement")).toBe("bottom");

    expect(arrowEl).not.toBeNull();
    expect(arrowEl.getAttribute("data-component")).toBe("Popper");
    expect(arrowEl.getAttribute("data-part")).toBe("Arrow");
    expect(arrowEl.getAttribute("data-placement")).toBe("bottom");
    expect(arrowEl.getAttribute("aria-hidden")).toBe("true");
  });

  it("supports fine-grained composition via createPopper (Tier 2)", () => {
    const root = setup(() => {
      const popper = createPopper({
        placement: "top-start",
      });

      return popper.Root({}, [popper.Positioner({}, [popper.Arrow(), getDocument().createElement("div")])]);
    });

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;
    const arrowEl = root.querySelector("[data-part='Arrow']") as HTMLElement;

    expect(rootEl.getAttribute("data-placement")).toBe("top-start");
    expect(positionerEl.getAttribute("data-placement")).toBe("top-start");
    expect(arrowEl.getAttribute("data-placement")).toBe("top-start");
  });

  it("computes position and updates placement styles in browser", async () => {
    if (isSSR) return;

    const anchor = getDocument().createElement("button");
    anchor.textContent = "Trigger";
    anchor.getBoundingClientRect = () => ({
      x: 100,
      y: 100,
      top: 100,
      bottom: 140,
      left: 100,
      right: 200,
      width: 100,
      height: 40,
      toJSON: () => {},
    });
    getDocument().body.appendChild(anchor);

    let popperInstance!: ReturnType<typeof createPopper>;
    const root = setup(() => {
      popperInstance = createPopper({
        anchorRef: () => anchor,
        placement: "bottom-start",
        gutter: 8,
      });

      return popperInstance.Root({}, [
        popperInstance.Positioner({}, [popperInstance.Arrow(), getDocument().createElement("div")]),
      ]);
    });

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;

    await popperInstance.updatePosition();

    expect(positionerEl.style.transform).toContain("translate3d");
    expect(positionerEl.style.getPropertyValue("--seidr-popper-content-transform-origin")).toBeTruthy();

    anchor.remove();
  });

  it("supports reactive placement observable and recalculates position when placement changes", async () => {
    if (isSSR) return;

    const anchor = getDocument().createElement("button");
    anchor.textContent = "Trigger";
    anchor.getBoundingClientRect = () => ({
      x: 200,
      y: 200,
      top: 200,
      bottom: 240,
      left: 200,
      right: 300,
      width: 100,
      height: 40,
      toJSON: () => {},
    });
    getDocument().body.appendChild(anchor);

    const placementVal = createValue<Placement>("bottom");
    let popperInstance!: ReturnType<typeof createPopper>;

    const root = setup(() => {
      popperInstance = createPopper({
        anchorRef: () => anchor,
        placement: placementVal,
        gutter: 8,
        flip: false,
      });

      return popperInstance.Root({}, [
        popperInstance.Positioner({}, [popperInstance.Arrow(), getDocument().createElement("div")]),
      ]);
    });

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;

    await popperInstance.updatePosition();
    expect(popperInstance.currentPlacement()).toBe("bottom");
    expect(positionerEl.getAttribute("data-placement")).toBe("bottom");

    placementVal("top");
    await popperInstance.updatePosition();
    expect(popperInstance.currentPlacement()).toBe("top");
    expect(positionerEl.getAttribute("data-placement")).toBe("top");

    anchor.remove();
  });

  it("supports sameWidth option to set anchor width CSS custom property", async () => {
    if (isSSR) return;

    const anchor = getDocument().createElement("button");
    anchor.getBoundingClientRect = () => ({
      x: 50,
      y: 50,
      top: 50,
      bottom: 90,
      left: 50,
      right: 250,
      width: 200,
      height: 40,
      toJSON: () => {},
    });
    getDocument().body.appendChild(anchor);

    let popperInstance!: ReturnType<typeof createPopper>;
    const root = setup(() => {
      popperInstance = createPopper({
        anchorRef: () => anchor,
        sameWidth: true,
      });

      return popperInstance.Root({}, [popperInstance.Positioner({}, [getDocument().createElement("div")])]);
    });

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;

    await popperInstance.updatePosition();

    expect(positionerEl.style.getPropertyValue("--seidr-popper-anchor-width")).toBe("200px");
    expect(positionerEl.style.width).toBe("200px");

    anchor.remove();
  });

  it("renders Tier-1 Popper children and content prop and does not leak PopperFactory", () => {
    expect("PopperFactory" in popperExports).toBe(false);

    const root = setup(() =>
      Popper({
        placement: "bottom",
        showArrow: true,
        children: "Floating Body",
      }),
    );

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;
    expect(positionerEl.textContent).toContain("Floating Body");

    unmount();
    target.remove();

    const rootContent = setup(() =>
      Popper({
        placement: "top",
        content: "Named Content",
      }),
    );

    const contentPositioner = rootContent.querySelector("[data-part='Positioner']") as HTMLElement;
    expect(contentPositioner.textContent).toContain("Named Content");
  });

  it("constructs PopperArrow SVG via DOM nodes and updates rotation reactively", async () => {
    let placementVal!: ReturnType<typeof createValue<Placement>>;
    let popperInstance!: ReturnType<typeof createPopper>;

    const root = setup(() => {
      placementVal = createValue<Placement>("bottom");
      popperInstance = createPopper({
        placement: placementVal,
        flip: false,
        getAnchorRect: () => ({ x: 100, y: 100, width: 80, height: 30 }),
      });

      return popperInstance.Root({}, [popperInstance.Positioner({}, [popperInstance.Arrow({ size: 24 })])]);
    });

    const arrowEl = root.querySelector("[data-part='Arrow']") as HTMLElement;
    const svgEl = arrowEl.querySelector("svg") as SVGSVGElement;
    const pathEl = svgEl?.querySelector("path");

    expect(svgEl).not.toBeNull();
    expect(svgEl.getAttribute("viewBox")).toBe("0 0 30 30");
    expect(svgEl.getAttribute("width")).toBe("24");
    expect(svgEl.getAttribute("height")).toBe("24");
    expect(svgEl.style.transform).toBe("rotate(0deg)");
    expect(pathEl).not.toBeNull();
    expect(pathEl?.getAttribute("fill")).toBe("currentColor");

    if (!isSSR) {
      placementVal("top");
      await popperInstance.updatePosition();
      expect(svgEl.style.transform).toBe("rotate(180deg)");
    }
  });

  it("forwards user refs on Positioner and Arrow via composeRefs and clears them on unmount", () => {
    let posUserRef!: ReturnType<typeof createRef<HTMLDivElement>>;
    let arrowUserRef!: ReturnType<typeof createRef<HTMLDivElement>>;
    let popperInstance!: ReturnType<typeof createPopper>;

    const root = setup(() => {
      posUserRef = createRef<HTMLDivElement>();
      arrowUserRef = createRef<HTMLDivElement>();
      popperInstance = createPopper({ placement: "bottom" });
      return popperInstance.Root({}, [
        popperInstance.Positioner({ ref: posUserRef }, [popperInstance.Arrow({ ref: arrowUserRef })]),
      ]);
    });

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLDivElement;
    const arrowEl = root.querySelector("[data-part='Arrow']") as HTMLDivElement;

    expect(posUserRef()).toBe(positionerEl);
    expect(popperInstance.positionerRef()).toBe(positionerEl);
    expect(arrowUserRef()).toBe(arrowEl);
    expect(popperInstance.arrowRef()).toBe(arrowEl);

    unmount();

    expect(posUserRef()).toBeNull();
    expect(popperInstance.positionerRef()).toBeNull();
    expect(arrowUserRef()).toBeNull();
    expect(popperInstance.arrowRef()).toBeNull();
  });

  it("keeps static placement unwrapped without allocating a reactive observable", () => {
    let popperInstance!: ReturnType<typeof createPopper>;

    setup(() => {
      popperInstance = createPopper({ placement: "right-start" });
      return popperInstance.Root({}, [popperInstance.Positioner()]);
    });

    expect(isValue(popperInstance.placement)).toBe(false);
    expect(popperInstance.placement).toBe("right-start");
  });

  it("supports virtual-only getAnchorRect without a real DOM anchor element", async () => {
    if (isSSR) return;

    let rect = { x: 150, y: 200, width: 0, height: 0 };
    let popperInstance!: ReturnType<typeof createPopper>;

    const root = setup(() => {
      popperInstance = createPopper({
        getAnchorRect: () => rect,
        placement: "bottom-start",
        flip: false,
        slide: false,
      });

      return popperInstance.Root({}, [popperInstance.Positioner({}, [getDocument().createElement("div")])]);
    });

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;

    await popperInstance.updatePosition();
    expect(positionerEl.style.transform).toMatch(/^translate3d\(150px, 200px, 0(?:px)?\)$/);

    rect = { x: 260, y: 310, width: 0, height: 0 };
    await popperInstance.updatePosition();
    expect(positionerEl.style.transform).toMatch(/^translate3d\(260px, 310px, 0(?:px)?\)$/);
  });

  it("watches reactive ObservableValue anchorRef and contentRef changes", async () => {
    if (isSSR) return;

    const anchorA = getDocument().createElement("button");
    anchorA.getBoundingClientRect = () => ({
      x: 40,
      y: 60,
      top: 60,
      bottom: 100,
      left: 40,
      right: 140,
      width: 100,
      height: 40,
      toJSON: () => {},
    });
    const anchorB = getDocument().createElement("button");
    anchorB.getBoundingClientRect = () => ({
      x: 240,
      y: 160,
      top: 160,
      bottom: 200,
      left: 240,
      right: 340,
      width: 100,
      height: 40,
      toJSON: () => {},
    });
    const contentEl = getDocument().createElement("div");
    contentEl.style.zIndex = "42";
    getDocument().body.append(anchorA, anchorB, contentEl);

    const primaryRef = createRef<HTMLElement>();
    const fallbackRef = createRef<HTMLElement>();
    const derivedAnchor = mergeValues(() => primaryRef() ?? fallbackRef(), { parents: [primaryRef, fallbackRef] });
    const reactiveContent = createValue<HTMLElement | null>(null);

    let popperInstance!: ReturnType<typeof createPopper>;

    const root = setup(() => {
      popperInstance = createPopper({
        anchorRef: derivedAnchor,
        contentRef: reactiveContent,
        placement: "bottom-start",
        flip: false,
        slide: false,
      });

      return popperInstance.Root({}, [popperInstance.Positioner({}, [getDocument().createElement("div")])]);
    });

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;

    fallbackRef(anchorA);
    await vi.waitFor(() => {
      expect(positionerEl.style.transform).toMatch(/^translate3d\(40px, 100px, 0(?:px)?\)$/);
    });

    primaryRef(anchorB);
    await vi.waitFor(() => {
      expect(positionerEl.style.transform).toMatch(/^translate3d\(240px, 200px, 0(?:px)?\)$/);
    });

    reactiveContent(contentEl);
    await vi.waitFor(() => {
      expect(positionerEl.style.zIndex).toBe("42");
    });

    anchorA.remove();
    anchorB.remove();
    contentEl.remove();
  });

  it("watches useDirection() changes and updates transform-origin dynamically", async () => {
    if (isSSR) return;

    const dir = createValue<Direction>("ltr");
    let popperInstance!: ReturnType<typeof createPopper>;

    const root = setup(() => {
      useDirection(dir);
      popperInstance = createPopper({
        getAnchorRect: () => ({ x: 120, y: 120, width: 100, height: 40 }),
        placement: "bottom-start",
        flip: false,
      });

      return popperInstance.Root({}, [popperInstance.Positioner({}, [getDocument().createElement("div")])]);
    });

    const positionerEl = root.querySelector("[data-part='Positioner']") as HTMLElement;

    await popperInstance.updatePosition();
    expect(positionerEl.style.getPropertyValue("--seidr-popper-content-transform-origin")).toBe("top left");

    dir("rtl");
    await vi.waitFor(() => {
      expect(positionerEl.style.getPropertyValue("--seidr-popper-content-transform-origin")).toBe("top right");
    });
  });

  it("should have no accessibility violations (axe)", async () => {
    if (isSSR) return;

    const root = setup(() =>
      Popper({
        placement: "bottom",
        showArrow: true,
      }),
    );

    expect(await axe(root)).toHaveNoViolations();
  });
});
