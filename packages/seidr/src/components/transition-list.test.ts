import { describe, expect, it, vi } from "vitest";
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
import { Show } from "./show.js";
import { TransitionList } from "./transition-list.js";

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

describe("TransitionList", () => {
  it("holds the original positions until independent exits complete, even on another update", async () => {
    const rows = createValue([1, 2, 3, 4]);
    const disposed: number[] = [];
    const dispose = mount(
      () =>
        TransitionList(
          rows,
          (id) => id,
          (row) => {
            onUnmounted(() => disposed.push(row()));
            return $("li", String(row()));
          },
        ),
      document.body,
    );
    const [one, two, three, four] = document.querySelectorAll("li");
    const a = motion();
    const b = motion();
    animateExit(two, a);
    animateExit(three, b);
    rows([1, 4]);
    expect([...document.querySelectorAll("li")]).toEqual([one, two, three, four]);
    expect(document.querySelectorAll("li[inert][data-exiting]")).toHaveLength(2);
    rows([1, 4, 5]);
    expect(document.body.textContent).toBe("12345");
    expect(disposed).toEqual([]);
    b.resolve();
    await Promise.allSettled([b.animation.finished]);
    expect(document.body.textContent).toBe("1245");
    expect(disposed).toEqual([3]);
    a.reject(new Error("cancelled"));
    await Promise.allSettled([a.animation.finished]);
    expect(document.body.textContent).toBe("145");
    expect(disposed).toEqual([3, 2]);
    dispose();
    expect(rows.observerCount).toBe(0);
    expect(disposed.sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("moves and exits the current roots after a reactive row replaces its content", async () => {
    const rows = createValue([1, 2]);
    const label = createValue("old");
    const dispose = mount(
      () =>
        TransitionList(
          rows,
          (id) => id,
          (item) => (item() === 1 ? label.as((text) => $("li", text)) : $("li", "B")),
        ),
      document.body,
    );
    label("updated");
    const updated = document.querySelector("li")!;
    const exit = motion();
    animateExit(updated, exit);
    rows([2, 1]);
    expect(document.body.textContent).toBe("Bupdated");
    rows([2]);
    expect(updated.matches("[inert][data-exiting]")).toBe(true);
    exit.resolve();
    await Promise.allSettled([exit.animation.finished]);
    expect(document.body.textContent).toBe("B");
    dispose();
  });

  it("restores a removed key with updated data and retains its local state through reorder", async () => {
    const rows = createValue([
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ]);
    const dispose = mount(
      () =>
        TransitionList(
          rows,
          (x) => x.id,
          (item) => $("li", [item.as((x) => x.label), $("input")]),
        ),
      document.body,
    );
    const [a, b] = document.querySelectorAll("li");
    const input = a.querySelector("input")!;
    input.value = "draft";
    const old = motion();
    animateExit(a, old);
    rows(rows().slice(1));
    expect(a.hasAttribute("data-exiting")).toBe(true);
    rows([...rows(), { id: "a", label: "updated" }]);
    old.resolve();
    await Promise.allSettled([old.animation.finished]);
    expect(document.querySelector("li")).toBe(b);
    expect(document.querySelector("li:last-child")).toBe(a);
    expect(a.textContent).toBe("updated");
    expect(a.querySelector("input")!.value).toBe("draft");
    expect(a.hasAttribute("data-exiting")).toBe(false);
    expect(a.hasAttribute("inert")).toBe(false);
    dispose();
  });

  it("unmounts unanimated rows immediately and cancels pending exits when the list is removed", async () => {
    const rows = createValue([1, 2]);
    const enabled = createValue(true);
    const dispose = mount(
      () =>
        Show(enabled, () =>
          TransitionList(
            rows,
            (id) => id,
            (item) => $("li", String(item())),
          ),
        ),
      document.body,
    );
    const exit = motion();
    const [a, b] = document.querySelectorAll("li");
    animateExit(a, exit);
    rows([]);
    expect(b.isConnected).toBe(false);
    expect(a.isConnected).toBe(true);
    enabled(false);
    expect(a.isConnected).toBe(false);
    expect(rows.observerCount).toBe(0);
    exit.resolve();
    await Promise.allSettled([exit.animation.finished]);
    expect(document.querySelector("li")).toBeNull();
    dispose();
  });

  it("isolates identical keys across lists and tracks all roots in a row", async () => {
    const rows = createValue([1]);
    const render = () =>
      TransitionList(
        rows,
        (id) => id,
        () => [$("strong", "A"), $("em", "B")],
      );
    const dispose = mount(() => [render(), render()], document.body);
    const [a, b] = document.querySelectorAll("em");
    const first = motion();
    const second = motion();
    animateExit(a, first);
    animateExit(b, second);
    const keys = [...getAppState().data.keys()];
    rows([]);
    expect(document.querySelectorAll("[data-exiting]")).toHaveLength(4);
    first.resolve();
    await Promise.allSettled([first.animation.finished]);
    expect(a.isConnected).toBe(false);
    expect(b.isConnected).toBe(true);
    expect(document.body.textContent).toBe("AB");
    rows([1]);
    second.resolve();
    await Promise.allSettled([second.animation.finished]);
    expect(document.querySelectorAll("em")[1]).toBe(b);
    expect([...getAppState().data.keys()]).toEqual(keys);
    dispose();
  });

  it("hydrates a derived list and allows exits on claimed rows", async () => {
    let source!: Value<number[]>;
    const App = () => {
      source = createValue([1, 2]);
      return $("ul", [
        TransitionList(
          source.as((numbers) => numbers.filter(Boolean)),
          (id) => id,
          (item) => $("li", String(item())),
        ),
      ]);
    };
    const stopServer = enableSSRMode();
    const { html, hydrationData } = await renderToString(App).finally(stopServer);
    expect(unpackHydrationState(hydrationData.data[DATA_KEY_STATE])).toEqual(new Map([[source.id, [1, 2]]]));
    const stopClient = enableClientMode();
    try {
      document.body.innerHTML = html;
      const [a, b] = document.querySelectorAll("li");
      const dispose = hydrate(App, document.body, hydrationData);
      const exit = motion();
      animateExit(a, exit);
      source([2]);
      expect(a.isConnected).toBe(true);
      expect(a.hasAttribute("data-exiting")).toBe(true);
      exit.resolve();
      await Promise.allSettled([exit.animation.finished]);
      expect(a.isConnected).toBe(false);
      expect(document.querySelector("li")).toBe(b);
      dispose();
    } finally {
      stopClient();
    }
  });

  it("leaves ordinary List synchronous without reading animation state", () => {
    const items = createValue([1]);
    const dispose = mount(
      () =>
        List(
          items,
          (id) => id,
          () => $("li"),
        ),
      document.body,
    );
    const el = document.querySelector("li")!;
    const read = vi.fn(() => [motion().animation]);
    Object.defineProperty(el, "getAnimations", { value: read });
    items([]);
    expect(read).not.toHaveBeenCalled();
    expect(el.isConnected).toBe(false);
    dispose();
  });
});
