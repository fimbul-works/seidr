import {
  createComponent,
  createRef,
  createValue,
  isValue,
  mount,
  type SeidrChild,
  SeidrError,
  Show,
  unwrapValue,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createNavigationMenu, NavigationMenu, type NavigationMenuItemDescriptor } from "./index.js";
import { NavigationMenuMenu } from "./navigation-menu-menu.js";
import { NavigationMenuViewport } from "./navigation-menu-viewport.js";

describeDualMode("NavigationMenu", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
  });

  const setup = (factory: () => SeidrChild) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should render default structure, roles, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      NavigationMenu({
        id: "test-nav",
        items: [
          {
            value: "products",
            trigger: "Products",
            items: [
              { value: "analytics", label: "Analytics" },
              { value: "commerce", label: "Commerce" },
            ],
          },
          {
            href: "https://example.com/docs",
            trigger: "Docs",
          },
        ],
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.tagName.toLowerCase()).toBe("nav");
    expect(rootEl.getAttribute("data-component")).toBe("NavigationMenu");

    const listEl = root.querySelector("[data-part='List']") as HTMLElement;
    expect(listEl).not.toBeNull();
    expect(listEl.tagName.toLowerCase()).toBe("ul");
    expect(listEl.getAttribute("role")).toBe("menubar");
    expect(listEl.getAttribute("aria-orientation")).toBe("horizontal");

    const menus = root.querySelectorAll("[data-part='Menu']");
    expect(menus.length).toBe(2);
    expect(menus[0].getAttribute("role")).toBe("none");

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(trigger).not.toBeNull();
    expect(trigger.getAttribute("role")).toBe("menuitem");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.textContent).toBe("Products");
    expect(String(trigger.getAttribute("tabindex"))).toBe("0");

    const link = root.querySelector("[data-part='Link']") as HTMLElement;
    expect(link).not.toBeNull();
    expect(link.getAttribute("role")).toBe("menuitem");
    expect(link.getAttribute("href")).toBe("https://example.com/docs");
    expect(link.textContent).toBe("Docs");
    expect(String(link.getAttribute("tabindex"))).toBe("-1");

    if (!isSSR) {
      expect(root.querySelector("[data-part='Content']")).toBeNull();
    }
  });

  it("supports fine-grained composition via createNavigationMenu (Tier 2)", () => {
    let navInstance!: ReturnType<typeof createNavigationMenu>;

    const root = setup(() => {
      navInstance = createNavigationMenu({ id: "custom-nav" });
      const productsMenu = navInstance.createMenu("products");

      return navInstance.Root({}, [
        navInstance.List({}, [
          navInstance.Menu({ value: "products" }, [
            productsMenu.Trigger({}, "Explore Products"),
            productsMenu.Content({}, [
              productsMenu.Item({ value: "saas" }, "SaaS Platform"),
              productsMenu.Item({ value: "api" }, "Developer API"),
            ]),
          ]),
          navInstance.Menu({ value: "pricing" }, [navInstance.Link({ href: "/pricing" }, "Pricing")]),
        ]),
        navInstance.Viewport(),
      ]);
    });

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(trigger).not.toBeNull();
    expect(trigger.textContent).toBe("Explore Products");

    const viewport = root.querySelector("[data-part='Viewport']") as HTMLElement;
    expect(viewport).not.toBeNull();
    expect(viewport.getAttribute("data-component")).toBe("NavigationMenu");
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("opens menu after hover delay and closes after leave delay", () => {
        vi.useFakeTimers();
        try {
          let navInstance!: ReturnType<typeof createNavigationMenu>;

          const root = setup(() => {
            navInstance = createNavigationMenu({
              id: "hover-nav",
              delayDuration: 150,
              skipDelayDuration: 250,
            });
            const menu1 = navInstance.createMenu("menu1");

            return navInstance.Root({}, [
              navInstance.List({}, [
                navInstance.Menu({ value: "menu1" }, [
                  menu1.Trigger({}, "Menu 1"),
                  menu1.Content({}, [menu1.Item({ value: "item1" }, "Item 1")]),
                ]),
              ]),
            ]);
          });

          const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          // 1. Pointer enters trigger -> starts hover timer
          trigger.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
          expect(unwrapValue(navInstance.isOpen)).toBe(false);

          // Advance 100ms: still closed
          vi.advanceTimersByTime(100);
          expect(unwrapValue(navInstance.isOpen)).toBe(false);

          // Advance remaining 50ms: opens!
          vi.advanceTimersByTime(50);
          expect(unwrapValue(navInstance.isOpen)).toBe(true);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();

          // 2. Pointer leaves trigger -> starts leave timer (250ms)
          trigger.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
          expect(unwrapValue(navInstance.isOpen)).toBe(true);

          // Advance 200ms: still open
          vi.advanceTimersByTime(200);
          expect(unwrapValue(navInstance.isOpen)).toBe(true);

          // Advance remaining 50ms: closes!
          vi.advanceTimersByTime(50);
          expect(unwrapValue(navInstance.isOpen)).toBe(false);
        } finally {
          vi.useRealTimers();
        }
      });

      it("grace period: switches immediately without delay when already open", () => {
        vi.useFakeTimers();
        try {
          let navInstance!: ReturnType<typeof createNavigationMenu>;

          const root = setup(() => {
            navInstance = createNavigationMenu({
              id: "grace-nav",
              delayDuration: 200,
            });
            const menu1 = navInstance.createMenu("menu1");
            const menu2 = navInstance.createMenu("menu2");

            return navInstance.Root({}, [
              navInstance.List({}, [
                navInstance.Menu({ value: "menu1" }, [
                  menu1.Trigger({}, "Menu 1"),
                  menu1.Content({}, [menu1.Item({ value: "m1-i" }, "Item 1")]),
                ]),
                navInstance.Menu({ value: "menu2" }, [
                  menu2.Trigger({}, "Menu 2"),
                  menu2.Content({}, [menu2.Item({ value: "m2-i" }, "Item 2")]),
                ]),
              ]),
            ]);
          });

          const triggers = root.querySelectorAll("[data-part='Trigger']");
          const trigger1 = triggers[0] as HTMLElement;
          const trigger2 = triggers[1] as HTMLElement;

          // Hover menu 1 and open it
          trigger1.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
          vi.advanceTimersByTime(200);
          expect(unwrapValue(navInstance.value)).toBe("menu1");

          // Hover menu 2 while menu 1 is open -> instant switch (0ms delay)!
          trigger2.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
          expect(unwrapValue(navInstance.value)).toBe("menu2");
        } finally {
          vi.useRealTimers();
        }
      });

      it("cancels leave timer when pointer enters Content", () => {
        vi.useFakeTimers();
        try {
          let navInstance!: ReturnType<typeof createNavigationMenu>;

          const root = setup(() => {
            navInstance = createNavigationMenu({
              id: "content-grace-nav",
              delayDuration: 100,
              skipDelayDuration: 200,
            });
            const menu1 = navInstance.createMenu("menu1");

            return navInstance.Root({}, [
              navInstance.List({}, [
                navInstance.Menu({ value: "menu1" }, [
                  menu1.Trigger({}, "Menu 1"),
                  menu1.Content({}, [menu1.Item({ value: "item1" }, "Item 1")]),
                ]),
              ]),
            ]);
          });

          const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
          trigger.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
          vi.advanceTimersByTime(100);
          expect(unwrapValue(navInstance.isOpen)).toBe(true);

          // Leave trigger -> starts 200ms timer
          trigger.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
          vi.advanceTimersByTime(100);

          // Enter Content -> cancels leave timer!
          const content = root.querySelector("[data-part='Content']") as HTMLElement;
          content.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));

          // Advance 200ms: still open because timer was cancelled!
          vi.advanceTimersByTime(200);
          expect(unwrapValue(navInstance.isOpen)).toBe(true);

          // Leave Content -> starts 200ms timer
          content.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
          vi.advanceTimersByTime(200);
          expect(unwrapValue(navInstance.isOpen)).toBe(false);
        } finally {
          vi.useRealTimers();
        }
      });

      it("toggles open/close on trigger click", () => {
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "click-nav" });
          const menu = navInstance.createMenu("m");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m" }, [
                menu.Trigger({}, "Click Menu"),
                menu.Content({}, [menu.Item({ value: "item" }, "Item")]),
              ]),
            ]),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(unwrapValue(navInstance.isOpen)).toBe(false);

        trigger.click();
        expect(unwrapValue(navInstance.isOpen)).toBe(true);

        trigger.click();
        expect(unwrapValue(navInstance.isOpen)).toBe(false);
      });

      it("supports roving tabindex and keyboard navigation across triggers and links", () => {
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "keyboard-nav" });
          const menu1 = navInstance.createMenu("m1");
          const menu2 = navInstance.createMenu("m2");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m1" }, [
                menu1.Trigger({}, "Trigger 1"),
                menu1.Content({}, [menu1.Item({ value: "i1" }, "Item 1")]),
              ]),
              navInstance.Menu({ value: "link" }, [navInstance.Link({ value: "link", href: "/docs" }, "Direct Link")]),
              navInstance.Menu({ value: "m2" }, [
                menu2.Trigger({}, "Trigger 2"),
                menu2.Content({}, [menu2.Item({ value: "i2" }, "Item 2")]),
              ]),
            ]),
          ]);
        });

        const list = root.querySelector("[data-part='List']") as HTMLElement;
        const trigger1 = root.querySelectorAll("[data-part='Trigger']")[0] as HTMLElement;
        const link = root.querySelector("[data-part='Link']") as HTMLElement;
        const trigger2 = root.querySelectorAll("[data-part='Trigger']")[1] as HTMLElement;

        expect(String(trigger1.getAttribute("tabindex"))).toBe("0");
        expect(String(link.getAttribute("tabindex"))).toBe("-1");
        expect(String(trigger2.getAttribute("tabindex"))).toBe("-1");

        // ArrowRight: focus moves to Direct Link
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("link");
        expect(String(link.getAttribute("tabindex"))).toBe("0");
        expect(String(trigger1.getAttribute("tabindex"))).toBe("-1");

        // ArrowRight again: focus moves to Trigger 2
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m2");

        // ArrowLeft: returns to Direct Link
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("link");

        // Home: goes to first item (Trigger 1)
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m1");

        // End: goes to last item (Trigger 2)
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m2");
      });

      it("closes open menu on Escape key", () => {
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "escape-nav" });
          const menu = navInstance.createMenu("esc-m");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "esc-m" }, [
                menu.Trigger({}, "Esc Menu"),
                menu.Content({}, [menu.Item({ value: "item" }, "Item")]),
              ]),
            ]),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        trigger.click();
        expect(unwrapValue(navInstance.isOpen)).toBe(true);

        const list = root.querySelector("[data-part='List']") as HTMLElement;
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(unwrapValue(navInstance.isOpen)).toBe(false);
      });

      it("dismisses open menu on outside pointer interaction", async () => {
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "outside-nav" });
          const menu = navInstance.createMenu("out-m");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "out-m" }, [
                menu.Trigger({}, "Outside Menu"),
                menu.Content({}, [menu.Item({ value: "item" }, "Item")]),
              ]),
            ]),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        trigger.click();
        expect(unwrapValue(navInstance.isOpen)).toBe(true);

        // Outside interaction requires ticking beyond the internal listener registration delay
        await new Promise((resolve) => setTimeout(resolve, 20));

        const outsideEl = getDocument().createElement("button");
        getDocument().body.appendChild(outsideEl);

        outsideEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
        expect(unwrapValue(navInstance.isOpen)).toBe(false);

        outsideEl.remove();
      });

      it("supports controlled state via value and onValueChange (writable Value, DerivedValue, and static null)", () => {
        const controlledVal = createValue<string | null>("menuA");
        const changeSpy = vi.fn();
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({
            id: "controlled-nav",
            value: controlledVal,
            onValueChange: (next) => {
              changeSpy(next);
              controlledVal(next);
            },
          });
          const menuA = navInstance.createMenu("menuA");
          const menuB = navInstance.createMenu("menuB");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "menuA" }, [
                menuA.Trigger({}, "Menu A"),
                menuA.Content({}, [menuA.Item({ value: "a1" }, "A1")]),
              ]),
              navInstance.Menu({ value: "menuB" }, [
                menuB.Trigger({}, "Menu B"),
                menuB.Content({}, [menuB.Item({ value: "b1" }, "B1")]),
              ]),
            ]),
          ]);
        });

        expect(unwrapValue(navInstance.value)).toBe("menuA");
        expect(unwrapValue(navInstance.isOpen)).toBe(true);

        // User interaction triggers onValueChange and updates writable controlled value
        const triggers = root.querySelectorAll("[data-part='Trigger']");
        (triggers[1] as HTMLElement).click();
        expect(controlledVal()).toBe("menuB");
        expect(changeSpy).toHaveBeenCalledWith("menuB");

        // Clicking open trigger closes and fires onValueChange(null)
        (triggers[1] as HTMLElement).click();
        expect(controlledVal()).toBeNull();
        expect(changeSpy).toHaveBeenCalledWith(null);

        // External parent mutations sync state cleanly without redundantly firing onValueChange
        changeSpy.mockClear();
        controlledVal("menuA");
        expect(unwrapValue(navInstance.value)).toBe("menuA");
        expect(unwrapValue(navInstance.isOpen)).toBe(true);
        expect(changeSpy).not.toHaveBeenCalled();

        controlledVal(null);
        expect(unwrapValue(navInstance.value)).toBeNull();
        expect(unwrapValue(navInstance.isOpen)).toBe(false);
        expect(changeSpy).not.toHaveBeenCalled();
      });

      it("handles read-only DerivedValue and controlled value: null without crashing or falling back to defaultValue", () => {
        const source = createValue<string | null>(null);
        const derivedVal = source.as((v) => v);
        const changeSpy = vi.fn();
        let navDerived!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navDerived = createNavigationMenu({
            id: "derived-nav",
            value: derivedVal,
            defaultValue: "m1",
            onValueChange: changeSpy,
          });
          const m1 = navDerived.createMenu("m1");

          return navDerived.Root({}, [
            navDerived.List({}, [
              navDerived.Menu({ value: "m1" }, [
                m1.Trigger({}, "M1"),
                m1.Content({}, [m1.Item({ value: "i1" }, "I1")]),
              ]),
            ]),
          ]);
        });

        // Controlled null must NOT fall back to defaultValue
        expect(unwrapValue(navDerived.value)).toBeNull();
        expect(unwrapValue(navDerived.isOpen)).toBe(false);

        // Clicking trigger notifies onValueChange without crashing on DerivedValue
        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        trigger.click();
        expect(changeSpy).toHaveBeenCalledWith("m1");
        expect(unwrapValue(navDerived.value)).toBeNull();

        // Parent updates source -> opens cleanly
        source("m1");
        expect(unwrapValue(navDerived.isOpen)).toBe(true);
      });

      it("handles reactive disabled on NavigationMenuLink without treating ObservableValue<false> as truthy", () => {
        const isDisabled = createValue(false);
        const clickSpy = vi.fn();
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "link-disabled-nav" });
          const m1 = navInstance.createMenu("m1");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m1" }, [
                m1.Trigger({}, "Menu 1"),
                m1.Content({}, [m1.Item({ value: "i1" }, "Item 1")]),
              ]),
              navInstance.Menu({ value: "docs" }, [
                navInstance.Link(
                  {
                    value: "docs",
                    href: "#docs",
                    disabled: isDisabled,
                    onclick: (e: PointerEvent) => {
                      e.preventDefault();
                      clickSpy();
                    },
                  },
                  "Docs",
                ),
              ]),
            ]),
          ]);
        });

        const link = root.querySelector("[data-part='Link']") as HTMLElement;
        expect(link.getAttribute("aria-disabled")).toBeNull();
        expect(link.hasAttribute("data-disabled")).toBe(false);

        // Enabled link responds to click & keyboard navigation
        link.click();
        expect(clickSpy).toHaveBeenCalledTimes(1);

        const list = root.querySelector("[data-part='List']") as HTMLElement;
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("docs");

        // Toggle reactive disabled -> true
        isDisabled(true);
        expect(link.getAttribute("aria-disabled")).toBe("true");
        expect(link.getAttribute("data-disabled")).toBe("");

        // Disabled link blocks click and is skipped during keyboard navigation
        link.click();
        expect(clickSpy).toHaveBeenCalledTimes(1);
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m1");
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m1");

        // Toggle back to false -> re-enabled cleanly
        isDisabled(false);
        expect(link.getAttribute("aria-disabled")).toBeNull();
        expect(link.hasAttribute("data-disabled")).toBe(false);
      });

      it("supports reactive disabled on createMenu and Trigger", () => {
        const menuDisabled = createValue(true);
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "menu-disabled-nav" });
          const m1 = navInstance.createMenu("m1");
          const m2 = navInstance.createMenu("m2", { disabled: menuDisabled });
          const m3 = navInstance.createMenu("m3");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m1" }, [m1.Trigger({}, "M1"), m1.Content({}, [m1.Item({ value: "1" }, "1")])]),
              navInstance.Menu({ value: "m2" }, [m2.Trigger({}, "M2"), m2.Content({}, [m2.Item({ value: "2" }, "2")])]),
              navInstance.Menu({ value: "m3" }, [m3.Trigger({}, "M3"), m3.Content({}, [m3.Item({ value: "3" }, "3")])]),
            ]),
          ]);
        });

        const triggers = root.querySelectorAll("[data-part='Trigger']");
        const trigger2 = triggers[1] as HTMLButtonElement;
        expect(trigger2.disabled).toBe(true);
        expect(trigger2.getAttribute("data-disabled")).toBe("");

        // Disabled menu cannot be opened and is skipped by ArrowRight
        navInstance.openMenu("m2");
        expect(unwrapValue(navInstance.isOpen)).toBe(false);

        const list = root.querySelector("[data-part='List']") as HTMLElement;
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m3");

        // Re-enable reactively
        menuDisabled(false);
        expect(trigger2.disabled).toBe(false);
        expect(trigger2.hasAttribute("data-disabled")).toBe(false);

        navInstance.openMenu("m2");
        expect(unwrapValue(navInstance.value)).toBe("m2");
      });

      it("unregisters NavigationMenuLink and createMenu cleanly on dynamic unmount", () => {
        const showMiddle = createValue(true);
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "cleanup-nav" });
          const m1 = navInstance.createMenu("m1");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m1" }, [
                m1.Trigger({}, "M1"),
                m1.Content({}, [m1.Item({ value: "i1" }, "I1")]),
              ]),
              Show(showMiddle, () =>
                navInstance.Menu({ value: "temp-link" }, [
                  navInstance.Link({ value: "temp-link", href: "#temp" }, "Temp"),
                ]),
              ),
            ]),
          ]);
        });

        const list = root.querySelector("[data-part='List']") as HTMLElement;
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("temp-link");

        // Unmount the link -> activeTrigger falls back to remaining trigger "m1"
        showMiddle(false);
        expect(navInstance.activeTrigger()).toBe("m1");
        expect(root.querySelector("[data-part='Link']")).toBeNull();
      });

      it("throws SeidrError when required instances are missing", () => {
        expect(() => NavigationMenuViewport({})).toThrow(SeidrError);
        expect(() => NavigationMenuMenu({ value: "x" })).toThrow(SeidrError);
      });

      it("forwards user refs via composeRefs and clears them to null on unmount", () => {
        const rootRef = createRef<HTMLElement>();
        const triggerRef = createRef<HTMLButtonElement>();
        const linkRef = createRef<HTMLAnchorElement>();
        const viewportRef = createRef<HTMLDivElement>();

        setup(() => {
          const nav = createNavigationMenu({ id: "ref-nav" });
          const m1 = nav.createMenu("m1");

          return nav.Root({ ref: rootRef }, [
            nav.List({}, [
              nav.Menu({ value: "m1" }, [
                m1.Trigger({ ref: triggerRef }, "Menu 1"),
                m1.Content({}, [m1.Item({ value: "i1" }, "Item 1")]),
              ]),
              nav.Menu({ value: "l1" }, [nav.Link({ value: "l1", href: "#l1", ref: linkRef }, "Link 1")]),
            ]),
            nav.Viewport({ ref: viewportRef }),
          ]);
        });

        expect(rootRef()).not.toBeNull();
        expect(triggerRef()).not.toBeNull();
        expect(linkRef()).not.toBeNull();
        expect(viewportRef()).not.toBeNull();

        unmount();
        expect(rootRef()).toBeNull();
        expect(triggerRef()).toBeNull();
        expect(linkRef()).toBeNull();
        expect(viewportRef()).toBeNull();
      });

      it("supports dynamic reactive Tier-1 items and preserves falsy numeric children like 0", () => {
        const items = createValue<NavigationMenuItemDescriptor[]>([
          {
            value: "p1",
            trigger: "Products",
            items: [{ value: "a1", label: "Analytics" }],
          },
          {
            href: "/count",
            trigger: 0,
          },
        ]);

        const root = setup(() => NavigationMenu({ id: "reactive-tier1", items }));

        const link = root.querySelector("[data-part='Link']") as HTMLElement;
        expect(link.textContent).toBe("0");

        // In-place update propagates reactively
        items([
          {
            value: "p1",
            trigger: "Updated Products",
            items: [{ value: "a1", label: "Analytics" }],
          },
          {
            href: "/count",
            trigger: "Updated Link",
          },
        ]);

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(trigger.textContent).toBe("Updated Products");
        expect(link.textContent).toBe("Updated Link");
      });

      it("cancels pending hover timers when unmounted", () => {
        vi.useFakeTimers();
        try {
          let navInstance!: ReturnType<typeof createNavigationMenu>;
          const root = setup(() => {
            navInstance = createNavigationMenu({ id: "timer-unmount", delayDuration: 200 });
            const m1 = navInstance.createMenu("m1");

            return navInstance.Root({}, [
              navInstance.List({}, [
                navInstance.Menu({ value: "m1" }, [
                  m1.Trigger({}, "Menu 1"),
                  m1.Content({}, [m1.Item({ value: "i1" }, "Item 1")]),
                ]),
              ]),
            ]);
          });

          const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
          trigger.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
          unmount();

          // Advancing past delayDuration must not open after unmount
          vi.advanceTimersByTime(300);
          expect(unwrapValue(navInstance.isOpen)).toBe(false);
        } finally {
          vi.useRealTimers();
        }
      });

      it("supports CheckboxItem and RadioGroup inside navigation dropdowns", () => {
        const checkedVal = createValue<boolean | "mixed">(false);
        const radioVal = createValue<string>("standard");
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "settings-nav" });
          const viewMenu = navInstance.createMenu("view");
          const radioGroup = viewMenu.createRadioGroup({
            value: radioVal,
            onChange: (v) => radioVal(v),
          });

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "view" }, [
                viewMenu.Trigger({}, "View Settings"),
                viewMenu.Content({}, [
                  viewMenu.CheckboxItem(
                    {
                      value: "dark",
                      checked: checkedVal,
                      onChange: (c) => checkedVal(c),
                    },
                    "Dark Mode",
                  ),
                  radioGroup.Root({}, [
                    radioGroup.Item({ value: "compact" }, "Compact"),
                    radioGroup.Item({ value: "standard" }, "Standard"),
                  ]),
                ]),
              ]),
            ]),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        trigger.click();
        expect(unwrapValue(navInstance.isOpen)).toBe(true);

        const chk = root.querySelector("[data-part='CheckboxItem']") as HTMLElement;
        expect(chk.getAttribute("aria-checked")).toBe("false");
        chk.click();
        expect(checkedVal()).toBe(true);

        const radios = root.querySelectorAll("[data-part='RadioItem']");
        expect(radios[1].getAttribute("aria-checked")).toBe("true");
        (radios[0] as HTMLElement).click();
        expect(radioVal()).toBe("compact");
      });

      it("supports vertical orientation", () => {
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({
            id: "vert-nav",
            orientation: "vertical",
          });
          const m1 = navInstance.createMenu("m1");
          const m2 = navInstance.createMenu("m2");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m1" }, [
                m1.Trigger({}, "M1"),
                m1.Content({}, [m1.Item({ value: "i1" }, "I1")]),
              ]),
              navInstance.Menu({ value: "m2" }, [
                m2.Trigger({}, "M2"),
                m2.Content({}, [m2.Item({ value: "i2" }, "I2")]),
              ]),
            ]),
          ]);
        });

        const list = root.querySelector("[data-part='List']") as HTMLElement;
        expect(list.getAttribute("aria-orientation")).toBe("vertical");

        // ArrowDown navigates vertically to next menu
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m2");

        // ArrowUp returns to previous menu
        list.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
        expect(navInstance.activeTrigger()).toBe("m1");
      });

      it("supports portaling content into NavigationMenuViewport via Portal", () => {
        let navInstance!: ReturnType<typeof createNavigationMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "viewport-portal-nav" });
          const m1 = navInstance.createMenu("m1");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m1" }, [
                m1.Trigger({}, "Products"),
                m1.Portal({}, [m1.Content({}, [m1.Item({ value: "p1" }, "Product 1")])]),
              ]),
            ]),
            navInstance.Viewport(),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        const viewport = root.querySelector("[data-part='Viewport']") as HTMLElement;
        expect(viewport.querySelector("[data-part='Content']")).toBeNull();

        trigger.click();
        expect(unwrapValue(navInstance.isOpen)).toBe(true);
        expect(viewport.querySelector("[data-part='Content']")).not.toBeNull();
      });

      it("keeps popper.positionerRef intact and does not recreate Viewport Portal when opening a menu", () => {
        let navInstance!: ReturnType<typeof createNavigationMenu>;
        let m1!: ReturnType<typeof navInstance.createMenu>;

        const root = setup(() => {
          navInstance = createNavigationMenu({ id: "viewport-portal-stable-nav" });
          m1 = navInstance.createMenu("m1");
          const m2 = navInstance.createMenu("m2");

          return navInstance.Root({}, [
            navInstance.List({}, [
              navInstance.Menu({ value: "m1" }, [
                m1.Trigger({}, "Products"),
                m1.Portal({}, [m1.Content({}, [m1.Item({ value: "p1" }, "Product 1")])]),
              ]),
              navInstance.Menu({ value: "m2" }, [
                m2.Trigger({}, "Docs"),
                m2.Portal({}, [m2.Content({}, [m2.Item({ value: "d1" }, "Doc 1")])]),
              ]),
            ]),
            navInstance.Viewport(),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
        const viewport = root.querySelector("[data-part='Viewport']") as HTMLElement;
        const initialComments = Array.from(viewport.childNodes)
          .filter((n) => n.nodeType === 8)
          .map((n) => n.nodeValue);

        trigger.click();
        const posEl = viewport.querySelector("[data-part='Positioner']");
        expect(posEl).not.toBeNull();
        expect(m1.popper.positionerRef()).toBe(posEl);

        const afterOpenComments = Array.from(viewport.childNodes)
          .filter((n) => n.nodeType === 8)
          .map((n) => n.nodeValue);
        expect(afterOpenComments).toEqual(initialComments);
      });

      it("supports Option A Portal with explicit target without mutating portalTarget and portal: false inline", () => {
        const customContainer = getDocument().createElement("div");
        getDocument().body.appendChild(customContainer);
        let navInstance!: ReturnType<typeof createNavigationMenu>;
        let m1PortalTargetBefore: HTMLElement | undefined;
        let m1PortalTargetAfter: HTMLElement | undefined;

        try {
          const root = setup(() => {
            navInstance = createNavigationMenu({ id: "custom-portal-nav", portalTarget: customContainer });
            const m1 = navInstance.createMenu("m1");
            const m2 = navInstance.createMenu("m2");
            m1PortalTargetBefore = m1.portalTarget;
            const portalEl = m1.Portal({}, [m1.Content({}, [m1.Item({ value: "p1" }, "Portaled Item")])]);
            m1PortalTargetAfter = m1.portalTarget;

            return navInstance.Root({}, [
              navInstance.List({}, [
                navInstance.Menu({ value: "m1" }, [m1.Trigger({}, "M1"), portalEl]),
                navInstance.Menu({ value: "m2" }, [
                  m2.Trigger({}, "M2"),
                  m2.Portal({ portal: false }, [m2.Content({}, [m2.Item({ value: "p2" }, "Inline Item")])]),
                ]),
              ]),
            ]);
          });

          expect(m1PortalTargetBefore).toBe(customContainer);
          expect(m1PortalTargetAfter).toBe(customContainer);

          const triggers = root.querySelectorAll("[data-part='Trigger']");
          (triggers[0] as HTMLElement).click();
          expect(customContainer.querySelector("[data-part='Content']")).not.toBeNull();

          (triggers[1] as HTMLElement).click();
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();
        } finally {
          customContainer.remove();
        }
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          NavigationMenu({
            id: "axe-nav",
            ariaLabel: "Site Navigation",
            items: [
              {
                value: "overview",
                trigger: "Overview",
                items: [
                  { value: "features", label: "Features" },
                  { value: "roadmap", label: "Roadmap" },
                ],
              },
              {
                value: "pricing",
                href: "/pricing",
                trigger: "Pricing",
              },
            ],
          }),
        );

        expect(await axe(root)).toHaveNoViolations();
      });
    });
  }

  it("keeps static controlled value and isOpen unwrapped while writable Value stays derived", () => {
    let staticOpen!: ReturnType<typeof createNavigationMenu>;
    let staticClosed!: ReturnType<typeof createNavigationMenu>;
    let writable!: ReturnType<typeof createNavigationMenu>;
    const source = createValue<string | null>("menu1");

    setup(() => {
      staticOpen = createNavigationMenu({ value: "menu1" });
      staticClosed = createNavigationMenu({ value: null });
      writable = createNavigationMenu({ value: source });
      return staticOpen.Root({}, []);
    });

    expect(isValue(staticOpen.value)).toBe(false);
    expect(staticOpen.value).toBe("menu1");
    expect(isValue(staticOpen.isOpen)).toBe(false);
    expect(staticOpen.isOpen).toBe(true);

    expect(isValue(staticClosed.value)).toBe(false);
    expect(staticClosed.value).toBeNull();
    expect(isValue(staticClosed.isOpen)).toBe(false);
    expect(staticClosed.isOpen).toBe(false);

    expect(isValue(writable.value) && writable.value.isDerived).toBe(true);
    expect(isValue(writable.isOpen) && writable.isOpen.isDerived).toBe(true);
  });
});
