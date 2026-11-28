import { createComponent, createRef, createValue, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DATA_TOP_LAYER_ATTR } from "../constants.js";
import { useHideOutside } from "./use-hide-outside.js";

describe("useHideOutside", () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it("sets aria-hidden on outside siblings and removes it on unmount", () => {
    const targetRef = createRef<HTMLDivElement>();

    const Comp = createComponent(() => {
      useHideOutside({
        targets: targetRef,
        root: container,
      });

      return $div({}, [
        $div({ ref: targetRef, id: "modal" }, "Modal content"),
        $div({ id: "sibling1" }, "Sibling 1"),
        $div({ id: "sibling2" }, "Sibling 2"),
      ]);
    });

    const unmount = mount(Comp, container);

    const modal = container.querySelector("#modal")!;
    const sibling1 = container.querySelector("#sibling1")!;
    const sibling2 = container.querySelector("#sibling2")!;

    expect(modal.getAttribute("aria-hidden")).toBeNull();
    expect(sibling1.getAttribute("aria-hidden")).toBe("true");
    expect(sibling2.getAttribute("aria-hidden")).toBe("true");

    unmount();

    expect(sibling1.getAttribute("aria-hidden")).toBeNull();
    expect(sibling2.getAttribute("aria-hidden")).toBeNull();
  });

  it("respects isDisabled prop", () => {
    const targetRef = createRef<HTMLDivElement>();
    const isDisabled = createValue(true);

    const Comp = createComponent(() => {
      useHideOutside({
        targets: targetRef,
        root: container,
        isDisabled,
      });

      return $div({}, [$div({ ref: targetRef, id: "target" }), $div({ id: "outside" })]);
    });

    const unmount = mount(Comp, container);

    const outside = container.querySelector("#outside")!;
    expect(outside.getAttribute("aria-hidden")).toBeNull();

    // Enable
    isDisabled(false);
    expect(outside.getAttribute("aria-hidden")).toBe("true");

    // Disable
    isDisabled(true);
    expect(outside.getAttribute("aria-hidden")).toBeNull();

    unmount();
  });

  it("reacts to array targets and keeps top-layer elements visible", () => {
    const target1Ref = createRef<HTMLDivElement>();
    const target2Ref = createRef<HTMLDivElement>();

    const Comp = createComponent(() => {
      useHideOutside({
        targets: [target1Ref, target2Ref],
        root: container,
      });

      return $div({}, [
        $div({ ref: target1Ref, id: "t1" }, "T1"),
        $div({ ref: target2Ref, id: "t2" }, "T2"),
        $div({ [DATA_TOP_LAYER_ATTR]: "", id: "toast" }, "Toast"),
        $div({ id: "outside" }, "Outside"),
      ]);
    });

    const unmount = mount(Comp, container);

    expect(container.querySelector("#t1")!.getAttribute("aria-hidden")).toBeNull();
    expect(container.querySelector("#t2")!.getAttribute("aria-hidden")).toBeNull();
    expect(container.querySelector("#toast")!.getAttribute("aria-hidden")).toBeNull();
    expect(container.querySelector("#outside")!.getAttribute("aria-hidden")).toBe("true");

    unmount();
  });

  it("decrements refCount cleanly when a hidden element is removed by MutationObserver", async () => {
    const target1Ref = createRef<HTMLDivElement>();
    const target2Ref = createRef<HTMLDivElement>();

    const Comp1 = createComponent(() => {
      useHideOutside({ targets: target1Ref, root: container });
      return $div({ ref: target1Ref, id: "t1" }, "T1");
    });

    const Comp2 = createComponent(() => {
      useHideOutside({ targets: target2Ref, root: container });
      return $div({ ref: target2Ref, id: "t2" }, "T2");
    });

    const sibling = document.createElement("div");
    sibling.id = "removable";
    container.appendChild(sibling);

    const unmount1 = mount(Comp1, container);
    const unmount2 = mount(Comp2, container);
    expect(sibling.getAttribute("aria-hidden")).toBe("true");

    // Removing sibling while Comp2 is active triggers Comp2's MutationObserver
    sibling.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));

    // Unmounting Comp2 and Comp1 should leave sibling clean with aria-hidden removed
    unmount2();
    unmount1();
    expect(sibling.getAttribute("aria-hidden")).toBeNull();
  });
});
