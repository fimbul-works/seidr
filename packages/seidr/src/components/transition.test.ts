import { afterEach, describe, expect, it, vi } from "vitest";
import { getAppState } from "../app-state/get-app-state.js";
import { mount } from "../dom/mount.js";
import { $ } from "../element/create-element.js";
import { onUnmounted } from "../hooks/on-unmounted.js";
import { DATA_KEY_STATE } from "../observable/constants.js";
import type { Value } from "../observable/types.js";
import { createValue } from "../observable/value.js";
import { hydrate } from "../ssr/hydrate/hydrate.js";
import { renderToString } from "../ssr/render-to-string.js";
import { unpackHydrationState } from "../ssr/util/state-tuple.js";
import { enableClientMode, enableSSRMode } from "../test-setup/index.js";
import { List } from "./list.js";
import { Portal } from "./portal.js";
import { Show } from "./show.js";
import { Transition } from "./transition.js";

// JSDOM has no animation engine. Model the style-dependent result of getAnimations().
function motion(playState: AnimationPlayState = "running", endTime = 100) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const animation = {
    playState,
    effect: { getComputedTiming: () => ({ endTime }) },
    finished: promise,
  };
  return { animation, resolve, reject };
}

function animateExit(el: Element, ...exits: ReturnType<typeof motion>[]) {
  Object.defineProperty(el, "getAnimations", {
    value: () => (el.hasAttribute("data-exiting") ? exits.map((exit) => exit.animation) : []),
  });
}

describe("Transition", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses normal synchronous removal without animation support and mounts lazily", () => {
    const open = createValue(false);
    const render = vi.fn(() => $("p", "Panel"));
    const dispose = mount(() => Transition(open, render), document.body);
    expect(render).not.toHaveBeenCalled();
    open(true);
    expect(document.body.textContent).toBe("Panel");
    open(false);
    expect(document.body.textContent).toBe("");
    dispose();
    expect(open.observerCount).toBe(0);
  });

  it("waits for all roots, including cancelled effects, without delaying neighboring Show branches", async () => {
    const open = createValue(true);
    const cleanup = vi.fn();
    const dispose = mount(
      () => [
        Show(open, () => $("aside")),
        Transition(open, () => {
          onUnmounted(cleanup);
          return [$("div"), $("section")];
        }),
      ],
      document.body,
    );
    const panel = document.querySelector("section")!;
    const fade = motion();
    const slide = motion();
    animateExit(document.querySelector("div")!, fade);
    animateExit(panel, slide);
    open(false);
    expect(document.querySelector("aside")).toBeNull();
    expect(document.querySelectorAll("[inert][data-exiting]")).toHaveLength(2);
    fade.reject(new Error("cancelled"));
    await Promise.allSettled([fade.animation.finished]);
    expect(panel.isConnected).toBe(true);
    expect(cleanup).not.toHaveBeenCalled();
    slide.resolve();
    await Promise.allSettled([slide.animation.finished]);
    expect(panel.isConnected).toBe(false);
    expect(cleanup).toHaveBeenCalledTimes(1);
    dispose();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("reverses in place, preserves existing inert state and ignores stale completions", async () => {
    const open = createValue(true);
    const first = motion();
    const second = motion();
    const dispose = mount(() => Transition(open, () => [$("input"), $("p")]), document.body);
    const input = document.querySelector("input")!;
    const other = document.querySelector("p")!;
    other.setAttribute("inert", "");
    input.value = "keep";
    const exits = [first, second];
    Object.defineProperty(input, "getAnimations", {
      value: () => (input.hasAttribute("data-exiting") ? [exits.shift()!.animation] : []),
    });
    open(false);
    open(true);
    expect(document.querySelector("input")).toBe(input);
    expect(input.value).toBe("keep");
    expect(input.hasAttribute("inert")).toBe(false);
    expect(other.hasAttribute("inert")).toBe(true);
    expect(document.querySelector("[data-exiting]")).toBeNull();
    open(false);
    first.resolve();
    await Promise.allSettled([first.animation.finished]);
    expect(input.isConnected).toBe(true);
    second.resolve();
    await Promise.allSettled([second.animation.finished]);
    expect(input.isConnected).toBe(false);
    dispose();
  });

  it("ignores pre-existing motion, paused animations and infinite loops", () => {
    const open = createValue(true);
    const dispose = mount(() => Transition(open, () => $("p")), document.body);
    const el = document.querySelector("p")!;
    const existing = motion().animation;
    Object.defineProperty(el, "getAnimations", {
      value: () =>
        el.hasAttribute("data-exiting")
          ? [existing, motion("paused").animation, motion("running", Infinity).animation]
          : [existing],
    });
    open(false);
    expect(el.isConnected).toBe(false);
    dispose();
  });

  it("bounds a stalled animation and releases the AppState entry", () => {
    vi.useFakeTimers();
    const open = createValue(true);
    const dispose = mount(() => Transition(open, () => $("p")), document.body);
    const el = document.querySelector("p")!;
    animateExit(el, motion());
    const keys = [...getAppState().data.keys()];
    open(false);
    expect(el.isConnected).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(el.isConnected).toBe(false);
    expect([...getAppState().data.keys()]).toEqual(keys);
    dispose();
  });

  it("keeps exits inside a portal independent and discards both on owner teardown", async () => {
    vi.useFakeTimers();
    const open = createValue(true);
    const target = document.body.appendChild(document.createElement("main"));
    const dispose = mount(
      () => Portal(target, () => [Transition(open, () => $("section")), Transition(open, () => $("aside"))]),
      document.body,
    );
    const first = motion();
    const last = motion();
    animateExit(target.querySelector("section")!, first);
    animateExit(target.querySelector("aside")!, last);
    open(false);
    first.resolve();
    await Promise.allSettled([first.animation.finished]);
    expect(target.children).toHaveLength(1);
    expect(target.querySelector("aside")).toBeTruthy();
    dispose();
    expect(target.children).toHaveLength(0);
    expect(open.observerCount).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    last.resolve();
    await Promise.allSettled([last.animation.finished]);
    expect(target.children).toHaveLength(0);
  });

  it("does not hold a removed list row or let its exit affect a reused key", async () => {
    const items = createValue([1]);
    const open = createValue(true);
    const dispose = mount(
      () =>
        List(
          items,
          (id) => id,
          () => $("li", [Transition(open, () => $("p"))]),
        ),
      document.body,
    );
    const exit = motion();
    animateExit(document.querySelector("p")!, exit);
    open(false);
    items([]);
    expect(document.querySelector("li")).toBeNull();
    expect(open.observerCount).toBe(0);
    items([1]);
    open(true);
    exit.resolve();
    await Promise.allSettled([exit.animation.finished]);
    expect(document.querySelector("p")).toBeTruthy();
    dispose();
  });

  it.each([true, false])("hydrates an initially %s branch without serializing exit state", async (initial) => {
    let open!: Value<boolean>;
    const App = () => {
      open = createValue(initial);
      return $("main", [Transition(open, () => $("p", "Panel")), $("span", "Sibling")]);
    };
    const stopServer = enableSSRMode();
    const { html, hydrationData } = await renderToString(App).finally(stopServer);
    expect(unpackHydrationState(hydrationData.data[DATA_KEY_STATE])).toEqual(new Map([[open.id, initial]]));
    const stopClient = enableClientMode();
    try {
      document.body.innerHTML = html;
      const panel = document.querySelector("p");
      const sibling = document.querySelector("span");
      expect(!!panel).toBe(initial);
      const dispose = hydrate(App, document.body, hydrationData);
      expect(document.querySelector("p")).toBe(panel);
      open(!initial);
      expect(!!document.querySelector("p")).toBe(!initial);
      expect(document.querySelector("span")).toBe(sibling);
      dispose();
    } finally {
      stopClient();
    }
  });
});
