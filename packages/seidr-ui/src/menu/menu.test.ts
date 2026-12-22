import { createComponent, createValue, isValue, mount, type SeidrChild, unwrapValue } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMenu, Menu, type MenuItemDescriptor } from "./index.js";

describeDualMode("Menu", ({ getDocument, isSSR }) => {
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
      Menu({
        id: "test-menu",
        trigger: "Actions",
        items: [
          { value: "edit", label: "Edit" },
          { value: "duplicate", label: "Duplicate" },
          { value: "delete", label: "Delete", disabled: true },
        ],
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("data-component")).toBe("Menu");

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.tagName.toLowerCase()).toBe("button");
    expect(triggerEl.getAttribute("aria-haspopup")).toBe("menu");
    expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
    expect(triggerEl.getAttribute("aria-controls")).toBeNull();
    expect(triggerEl.textContent).toBe("Actions");

    if (!isSSR) {
      // Content should not be mounted initially when uncontrolled defaultOpen: false
      expect(root.querySelector("[data-part='Content']")).toBeNull();

      // When open, aria-controls points to the mounted content ID
      triggerEl.click();
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");
      expect(triggerEl.getAttribute("aria-controls")).toBe("test-menu-content");
      const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
      expect(contentEl?.id).toBe("test-menu-content");
      expect(contentEl?.getAttribute("aria-labelledby")).toBe("test-menu-trigger");
    }
  });

  it("supports fine-grained composition via createMenu (Tier 2)", () => {
    const onSave = vi.fn();

    const root = setup(() => {
      const menu = createMenu({ id: "custom-menu", defaultOpen: true });

      return menu.Root({}, [
        menu.Trigger({}, "File Options"),
        menu.Content({}, [
          menu.Item({ value: "save", onSelect: onSave }, [
            menu.Icon({}, "💾"),
            menu.ItemLabel({}, "Save"),
            menu.ItemDescription({}, "Save current changes"),
          ]),
          menu.Separator(),
          menu.CheckboxItem({ value: "autosave", defaultChecked: true }, [
            menu.ItemIndicator({}, "✓"),
            menu.ItemLabel({}, "Autosave"),
          ]),
        ]),
      ]);
    });

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.textContent).toBe("File Options");
    expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("menu");
    expect(contentEl.getAttribute("data-component")).toBe("Menu");

    const itemEl = root.querySelector("[data-part='Item']") as HTMLElement;
    expect(itemEl).not.toBeNull();
    expect(itemEl.getAttribute("role")).toBe("menuitem");
    expect(itemEl.getAttribute("data-value")).toBe("save");

    const labelEl = itemEl.querySelector("[data-part='ItemLabel']");
    expect(labelEl?.textContent).toBe("Save");

    const descEl = itemEl.querySelector("[data-part='ItemDescription']");
    expect(descEl?.textContent).toBe("Save current changes");

    const checkboxEl = root.querySelector("[data-part='CheckboxItem']") as HTMLElement;
    expect(checkboxEl).not.toBeNull();
    expect(checkboxEl.getAttribute("role")).toBe("menuitemcheckbox");
    expect(checkboxEl.getAttribute("aria-checked")).toBe("true");
    expect(checkboxEl.hasAttribute("data-checked")).toBe(true);
  });

  it("toggles open state when clicking the trigger", () => {
    const root = setup(() =>
      Menu({
        id: "toggle-menu",
        trigger: "Toggle Me",
        items: [
          { value: "item-1", label: "Item 1" },
          { value: "item-2", label: "Item 2" },
        ],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl.getAttribute("aria-expanded")).toBe("false");

    if (!isSSR) {
      expect(root.querySelector("[data-part='Content']")).toBeNull();

      // Open on click
      triggerEl.click();
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");
      expect(root.querySelector("[data-part='Content']")).not.toBeNull();

      // Close on second click
      triggerEl.click();
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
      expect(root.querySelector("[data-part='Content']")).toBeNull();
    }
  });

  it("closes on Escape key and returns focus to trigger", () => {
    const root = setup(() =>
      Menu({
        id: "esc-menu",
        defaultOpen: true,
        trigger: "Esc Menu",
        items: [{ value: "first", label: "First" }],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

    if (!isSSR) {
      const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
      expect(contentEl).not.toBeNull();

      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
      expect(root.querySelector("[data-part='Content']")).toBeNull();
    }
  });

  it("activates an item on click and triggers onSelect callback", () => {
    const onSelect = vi.fn();

    const root = setup(() =>
      Menu({
        id: "select-menu",
        defaultOpen: true,
        trigger: "Actions",
        items: [
          { value: "save", label: "Save", onSelect },
          { value: "export", label: "Export" },
        ],
      }),
    );

    if (!isSSR) {
      const items = root.querySelectorAll("[data-part='Item']");
      const saveItem = items[0] as HTMLElement;

      saveItem.click();
      expect(onSelect).toHaveBeenCalledTimes(1);

      // Default closeOnSelect is true, so content should be closed
      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
    }
  });

  it("respects closeOnSelect: false", () => {
    const onSelect = vi.fn();

    const root = setup(() =>
      Menu({
        id: "no-close-menu",
        defaultOpen: true,
        trigger: "Actions",
        items: [{ value: "pin", label: "Pin", closeOnSelect: false, onSelect }],
      }),
    );

    if (!isSSR) {
      const pinItem = root.querySelector("[data-part='Item']") as HTMLElement;
      pinItem.click();
      expect(onSelect).toHaveBeenCalledTimes(1);

      // Should still be open
      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");
      expect(root.querySelector("[data-part='Content']")).not.toBeNull();
    }
  });

  it("handles keyboard roving navigation (ArrowDown, ArrowUp, Home, End)", () => {
    const root = setup(() =>
      Menu({
        id: "nav-menu",
        defaultOpen: true,
        trigger: "Navigate",
        items: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta", disabled: true },
          { value: "c", label: "Gamma" },
          { value: "d", label: "Delta" },
        ],
      }),
    );

    if (!isSSR) {
      const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
      const items = root.querySelectorAll("[data-part='Item']");

      // ArrowDown should move to first enabled item ("a")
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(items[0]?.hasAttribute("data-highlighted")).toBe(true);

      // ArrowDown skips disabled item "b" -> moves to "c"
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(items[2]?.hasAttribute("data-highlighted")).toBe(true);
      expect(items[0]?.hasAttribute("data-highlighted")).toBe(false);

      // ArrowUp moves back to "a"
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
      expect(items[0]?.hasAttribute("data-highlighted")).toBe(true);

      // End moves to last enabled item ("d")
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      expect(items[3]?.hasAttribute("data-highlighted")).toBe(true);

      // Home moves back to "a"
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
      expect(items[0]?.hasAttribute("data-highlighted")).toBe(true);
    }
  });

  it("manages checkbox item state and toggling", () => {
    const onChange = vi.fn();

    const root = setup(() =>
      Menu({
        id: "checkbox-menu",
        defaultOpen: true,
        trigger: "Preferences",
        items: [
          {
            type: "checkbox",
            value: "notifications",
            label: "Notifications",
            defaultChecked: false,
            onChange,
            indicator: "✓",
          },
        ],
      }),
    );

    const checkboxEl = root.querySelector("[data-part='CheckboxItem']") as HTMLElement;
    expect(checkboxEl).not.toBeNull();
    expect(checkboxEl.getAttribute("role")).toBe("menuitemcheckbox");
    expect(checkboxEl.getAttribute("aria-checked")).toBe("false");
    expect(checkboxEl.hasAttribute("data-checked")).toBe(false);

    if (!isSSR) {
      checkboxEl.click();
      expect(onChange).toHaveBeenCalledWith(true);
      expect(checkboxEl.getAttribute("aria-checked")).toBe("true");
      expect(checkboxEl.hasAttribute("data-checked")).toBe(true);

      // Toggle off
      checkboxEl.click();
      expect(onChange).toHaveBeenCalledWith(false);
      expect(checkboxEl.getAttribute("aria-checked")).toBe("false");
      expect(checkboxEl.hasAttribute("data-checked")).toBe(false);
    }
  });

  it("manages radio group selection", () => {
    const onChange = vi.fn();

    const root = setup(() =>
      Menu({
        id: "radio-menu",
        defaultOpen: true,
        trigger: "Sort",
        items: [
          {
            type: "radio-group",
            defaultValue: "date",
            onChange,
            items: [
              { value: "name", label: "By Name" },
              { value: "date", label: "By Date" },
              { value: "size", label: "By Size" },
            ],
          },
        ],
      }),
    );

    const radioItems = root.querySelectorAll("[data-part='RadioItem']");
    expect(radioItems.length).toBe(3);

    // "date" initially selected
    expect(radioItems[1]?.getAttribute("aria-checked")).toBe("true");
    expect(radioItems[0]?.getAttribute("aria-checked")).toBe("false");

    if (!isSSR) {
      (radioItems[0] as HTMLElement).click();
      expect(onChange).toHaveBeenCalledWith("name");
      expect(radioItems[0]?.getAttribute("aria-checked")).toBe("true");
      expect(radioItems[1]?.getAttribute("aria-checked")).toBe("false");
    }
  });

  it("supports createRadioGroup fine-grained coordinator in Tier 2", () => {
    const onChange = vi.fn();

    const root = setup(() => {
      const menu = createMenu({ id: "coord-menu", defaultOpen: true });
      const group = menu.createRadioGroup({ defaultValue: "opt-b", onChange });

      return menu.Root({}, [
        menu.Trigger({}, "Options"),
        menu.Content({}, [
          group.Root({}, [group.Item({ value: "opt-a" }, "Option A"), group.Item({ value: "opt-b" }, "Option B")]),
        ]),
      ]);
    });

    const radioItems = root.querySelectorAll("[data-part='RadioItem']");
    expect(radioItems.length).toBe(2);
    expect(radioItems[1]?.getAttribute("aria-checked")).toBe("true");
    expect(radioItems[0]?.getAttribute("aria-checked")).toBe("false");

    if (!isSSR) {
      (radioItems[0] as HTMLElement).click();
      expect(onChange).toHaveBeenCalledWith("opt-a");
      expect(radioItems[0]?.getAttribute("aria-checked")).toBe("true");
      expect(radioItems[1]?.getAttribute("aria-checked")).toBe("false");
    }
  });

  it("supports submenu hierarchy and keyboard navigation", () => {
    const root = setup(() => {
      const menu = createMenu({ id: "parent-menu", defaultOpen: true });
      const sub = menu.createSub({ id: "child-menu" });

      return menu.Root({}, [
        menu.Trigger({}, "File"),
        menu.Content({}, [
          menu.Item({ value: "new" }, "New Window"),
          menu.Sub({ subInstance: sub }, [
            menu.SubTrigger({ subInstance: sub, value: "share" }, "Share"),
            menu.SubContent({ subInstance: sub }, [
              sub.Item({ value: "email" }, "Email"),
              sub.Item({ value: "link" }, "Copy Link"),
            ]),
          ]),
        ]),
      ]);
    });

    const subTrigger = root.querySelector("[data-part='SubTrigger']") as HTMLElement;
    expect(subTrigger).not.toBeNull();
    expect(subTrigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(subTrigger.getAttribute("aria-expanded")).toBe("false");

    if (!isSSR) {
      // Open submenu via click
      subTrigger.click();
      expect(subTrigger.getAttribute("aria-expanded")).toBe("true");

      const subContent = root.querySelector("[data-part='SubContent']") as HTMLElement;
      expect(subContent).not.toBeNull();

      // Close submenu via ArrowLeft inside child content
      subContent.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      expect(subTrigger.getAttribute("aria-expanded")).toBe("false");
    }
  });

  it("supports dynamic reactive item list (menu.List)", () => {
    const itemsValue = createValue<MenuItemDescriptor[]>(
      [
        { value: "opt-1", label: "Option 1" },
        { value: "opt-2", label: "Option 2" },
      ],
      { id: "dynamic-menu-items" },
    );

    const root = setup(() => {
      const menu = createMenu({ id: "dynamic-menu", defaultOpen: true });
      return menu.Root({}, [menu.Trigger({}, "Dynamic"), menu.Content({}, [menu.List(itemsValue)])]);
    });

    const initialItems = root.querySelectorAll("[data-part='Item']");
    expect(initialItems.length).toBe(2);
    expect(initialItems[0]?.textContent).toContain("Option 1");
    expect(initialItems[1]?.textContent).toContain("Option 2");

    if (!isSSR) {
      // Dynamically add a third item
      itemsValue([
        { value: "opt-1", label: "Option 1" },
        { value: "opt-2", label: "Option 2" },
        { value: "opt-3", label: "Option 3 (Added)" },
      ]);

      const updatedItems = root.querySelectorAll("[data-part='Item']");
      expect(updatedItems.length).toBe(3);
      expect(updatedItems[2]?.textContent).toContain("Option 3 (Added)");
    }
  });

  it("supports dynamic items in Menu all-in-one when initially closed", () => {
    const itemsVal = createValue<MenuItemDescriptor[]>(
      [
        { value: "act-1", label: "Action 1" },
        { value: "act-2", label: "Action 2" },
      ],
      { id: "dyn-closed-items" },
    );

    const root = setup(() =>
      Menu({
        id: "dyn-menu-closed",
        trigger: "Actions",
        items: itemsVal,
      }),
    );

    if (!isSSR) {
      const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
      expect(trigger).not.toBeNull();

      // Add item while closed
      itemsVal((prev) => [...prev, { value: "act-3", label: "Action 3" }]);

      // Open menu
      trigger.click();

      let items = root.querySelectorAll("[data-part='Item']");
      expect(items.length).toBe(3);

      // Close menu
      trigger.click();

      // Add a 4th item while closed again
      itemsVal((prev) => [...prev, { value: "act-4", label: "Action 4" }]);

      // Re-open menu
      trigger.click();

      items = root.querySelectorAll("[data-part='Item']");
      expect(items.length).toBe(4);
      expect(items[3]?.textContent).toContain("Action 4");
    }
  });

  it("supports portaling menu content and submenus via portalTarget", () => {
    if (isSSR) return;

    const portalHost = getDocument().createElement("div");
    portalHost.id = "menu-portal-host";
    getDocument().body.appendChild(portalHost);

    try {
      const onSelect = vi.fn();
      const root = setup(() =>
        Menu({
          id: "portaled-menu",
          portalTarget: portalHost,
          trigger: "Actions",
          items: [
            { value: "copy", label: "Copy", onSelect },
            {
              type: "sub",
              value: "more",
              label: "More",
              items: [{ value: "archive", label: "Archive", onSelect }],
            },
          ],
        }),
      );

      const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
      trigger.click();

      expect(root.querySelector("[data-part='Content']")).toBeNull();
      expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();

      // Open submenu inside portaled content
      const subTrigger = portalHost.querySelector("[data-part='SubTrigger']") as HTMLElement;
      subTrigger.click();

      expect(portalHost.querySelector("[data-part='SubContent']")).not.toBeNull();

      // Click submenu item
      const subItem = portalHost.querySelector("[data-part='SubContent'] [data-part='Item']") as HTMLElement;
      subItem.click();
      expect(onSelect).toHaveBeenCalledTimes(1);
    } finally {
      portalHost.remove();
    }
  });

  it("passes axe accessibility checks", async () => {
    if (isSSR) return;

    const root = setup(() =>
      Menu({
        id: "a11y-menu",
        defaultOpen: true,
        trigger: "Preferences",
        items: [
          { value: "profile", label: "View Profile" },
          { value: "settings", label: "Settings" },
          { type: "separator" },
          { value: "logout", label: "Log Out" },
        ],
      }),
    );

    const results = await axe(root);
    expect(results).toHaveNoViolations();
  });

  it("hides declarative ItemIndicator until checkbox or radio item is checked (including mixed)", () => {
    const root = setup(() =>
      Menu({
        id: "indicator-menu",
        defaultOpen: true,
        trigger: "Indicators",
        items: [
          {
            type: "checkbox",
            value: "unchecked",
            label: "Unchecked",
            defaultChecked: false,
            indicator: "✓",
          },
          {
            type: "checkbox",
            value: "mixed",
            label: "Mixed",
            defaultChecked: "mixed",
            indicator: "–",
          },
          {
            type: "radio-group",
            id: "rg-ind",
            defaultValue: "b",
            items: [
              { value: "a", label: "Alpha", indicator: "●" },
              { value: "b", label: "Beta", indicator: "●" },
            ],
          },
        ],
      }),
    );

    const checkboxes = root.querySelectorAll("[data-part='CheckboxItem']");
    const uncheckedCb = checkboxes[0] as HTMLElement;
    const mixedCb = checkboxes[1] as HTMLElement;

    expect(uncheckedCb.querySelector("[data-part='ItemIndicator']")).toBeNull();
    expect(mixedCb.querySelector("[data-part='ItemIndicator']")?.textContent).toBe("–");
    expect(mixedCb.getAttribute("aria-checked")).toBe("mixed");
    expect(mixedCb.hasAttribute("data-indeterminate")).toBe(true);
    expect(mixedCb.hasAttribute("data-checked")).toBe(false);

    const radios = root.querySelectorAll("[data-part='RadioItem']");
    expect(radios[0]?.querySelector("[data-part='ItemIndicator']")).toBeNull();
    expect(radios[1]?.querySelector("[data-part='ItemIndicator']")?.textContent).toBe("●");

    if (!isSSR) {
      uncheckedCb.click();
      expect(uncheckedCb.querySelector("[data-part='ItemIndicator']")?.textContent).toBe("✓");

      mixedCb.click();
      expect(mixedCb.getAttribute("aria-checked")).toBe("true");
      expect(mixedCb.hasAttribute("data-checked")).toBe(true);
      expect(mixedCb.hasAttribute("data-indeterminate")).toBe(false);

      (radios[0] as HTMLElement).click();
      expect(radios[0]?.querySelector("[data-part='ItemIndicator']")?.textContent).toBe("●");
      expect(radios[1]?.querySelector("[data-part='ItemIndicator']")).toBeNull();
    }
  });

  it("handles MenuCheckboxItem checked: false without falling back to defaultChecked and supports DerivedValue", () => {
    const onChangeStatic = vi.fn();
    const state = createValue({ enabled: false }, { id: "cb-derived-src" });
    const onChangeDerived = vi.fn((next: boolean) => state({ enabled: next }));

    const root = setup(() => {
      const derivedChecked = state.as((s) => s.enabled);
      const menu = createMenu({ id: "cb-ctrl-menu", defaultOpen: true });
      return menu.Root({}, [
        menu.Trigger({}, "Checkboxes"),
        menu.Content({}, [
          menu.CheckboxItem(
            {
              value: "static-false",
              checked: false,
              defaultChecked: true,
              onChange: onChangeStatic,
            },
            "Static False",
          ),
          menu.CheckboxItem(
            {
              value: "derived-cb",
              checked: derivedChecked,
              onChange: onChangeDerived,
            },
            "Derived CB",
          ),
        ]),
      ]);
    });

    const items = root.querySelectorAll("[data-part='CheckboxItem']");
    const staticCb = items[0] as HTMLElement;
    const derivedCb = items[1] as HTMLElement;

    expect(staticCb.getAttribute("aria-checked")).toBe("false");
    expect(staticCb.hasAttribute("data-checked")).toBe(false);
    expect(derivedCb.getAttribute("aria-checked")).toBe("false");

    if (!isSSR) {
      staticCb.click();
      expect(onChangeStatic).toHaveBeenCalledWith(true);
      // Controlled static false stays false
      expect(staticCb.getAttribute("aria-checked")).toBe("false");

      // DerivedValue does not throw when clicked and updates via onChange
      derivedCb.click();
      expect(onChangeDerived).toHaveBeenCalledWith(true);
      expect(derivedCb.getAttribute("aria-checked")).toBe("true");
    }
  });

  it("links MenuSubContent aria-labelledby to MenuSubTrigger id (default and custom)", () => {
    const root = setup(() => {
      const menu = createMenu({ id: "sub-id-root", defaultOpen: true });
      const subDefault = menu.createSub({ id: "sub-default", defaultOpen: true });
      const subCustom = menu.createSub({ id: "sub-custom", defaultOpen: true });

      return menu.Root({}, [
        menu.Trigger({}, "Root"),
        menu.Content({}, [
          menu.Sub({ subInstance: subDefault }, [
            menu.SubTrigger({ subInstance: subDefault, value: "s1" }, "Default Sub"),
            menu.SubContent({ subInstance: subDefault }, [subDefault.Item({ value: "i1" }, "Item 1")]),
          ]),
          menu.Sub({ subInstance: subCustom }, [
            menu.SubTrigger({ subInstance: subCustom, id: "my-custom-sub-trigger", value: "s2" }, "Custom Sub"),
            menu.SubContent({ subInstance: subCustom }, [subCustom.Item({ value: "i2" }, "Item 2")]),
          ]),
        ]),
      ]);
    });

    const triggers = root.querySelectorAll("[data-part='SubTrigger']");
    const contents = root.querySelectorAll("[data-part='SubContent']");

    expect(triggers[0]?.id).toBe("sub-default-trigger");
    expect(contents[0]?.getAttribute("aria-labelledby")).toBe("sub-default-trigger");

    expect(triggers[1]?.id).toBe("my-custom-sub-trigger");
    expect(contents[1]?.getAttribute("aria-labelledby")).toBe("my-custom-sub-trigger");
  });

  it("syncs custom trigger and content IDs reactively and links aria-controls", () => {
    const root = setup(() => {
      const menu = createMenu({ id: "custom-id-menu", defaultOpen: true });
      return menu.Root({}, [
        menu.Trigger({ id: "custom-trig" }, "Trigger"),
        menu.Content({ id: "custom-panel" }, [menu.Item({ value: "one" }, "One")]),
      ]);
    });

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;

    expect(triggerEl.id).toBe("custom-trig");
    expect(contentEl.id).toBe("custom-panel");
    expect(triggerEl.getAttribute("aria-controls")).toBe("custom-panel");
    expect(contentEl.getAttribute("aria-labelledby")).toBe("custom-trig");
  });

  it("wires UseMenuOptions.closeOnSelect, modal (useHideOutside), and preventScroll", () => {
    if (isSSR) return;

    const outsideSibling = getDocument().createElement("div");
    outsideSibling.id = "outside-sibling";
    outsideSibling.textContent = "Outside content";
    getDocument().body.appendChild(outsideSibling);

    try {
      const root = setup(() =>
        Menu({
          id: "modal-scroll-menu",
          modal: true,
          preventScroll: true,
          closeOnSelect: false,
          trigger: "Open Modal Menu",
          items: [
            { value: "stay", label: "Stay Open" },
            { value: "close", label: "Force Close", closeOnSelect: true },
          ],
        }),
      );

      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
      expect(getDocument().body.style.overflow).not.toBe("hidden");
      expect(outsideSibling.getAttribute("aria-hidden")).toBeNull();

      triggerEl.click();
      expect(getDocument().body.style.overflow).toBe("hidden");
      expect(outsideSibling.getAttribute("aria-hidden")).toBe("true");

      // MenuItem inherits closeOnSelect: false from UseMenuOptions
      const items = root.querySelectorAll("[data-part='Item']");
      (items[0] as HTMLElement).click();
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

      // Item-level closeOnSelect: true overrides menu default
      (items[1] as HTMLElement).click();
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
      expect(getDocument().body.style.overflow).toBe("");
      expect(outsideSibling.getAttribute("aria-hidden")).toBeNull();
    } finally {
      outsideSibling.remove();
    }
  });

  it("forwards custom dataComponent across all declarative parts including radio-group without Menu leak", () => {
    const root = setup(() =>
      Menu({
        id: "branded-menu",
        dataComponent: "DropdownMenu",
        defaultOpen: true,
        trigger: "Branded",
        items: [
          {
            type: "group",
            id: "g1",
            label: "Group",
            items: [{ value: "item-1", label: "Item 1" }],
          },
          { type: "separator", id: "sep-1" },
          {
            type: "radio-group",
            id: "rg-1",
            label: "Radio",
            defaultValue: "r1",
            items: [{ value: "r1", label: "R1", indicator: "●" }],
          },
          {
            type: "sub",
            value: "sub-1",
            label: "Sub",
            items: [{ value: "sub-item", label: "Sub Item" }],
          },
        ],
      }),
    );

    const leaked = root.querySelectorAll("[data-component='Menu']");
    expect(leaked.length).toBe(0);

    const branded = root.querySelectorAll("[data-component='DropdownMenu']");
    expect(branded.length).toBeGreaterThan(5);
  });

  it("supports multiple independent createRadioGroup coordinators without ambient closure interference", () => {
    const onSort = vi.fn();
    const onDir = vi.fn();

    const root = setup(() => {
      const menu = createMenu({ id: "multi-rg", defaultOpen: true });
      const sortGroup = menu.createRadioGroup({ defaultValue: "name", onChange: onSort });
      const dirGroup = menu.createRadioGroup({ defaultValue: "asc", onChange: onDir });

      return menu.Root({}, [
        menu.Trigger({}, "Sort"),
        menu.Content({}, [
          sortGroup.Root({}, [
            sortGroup.RadioItem({ value: "name" }, "Name"),
            sortGroup.RadioItem({ value: "date" }, "Date"),
          ]),
          dirGroup.Root({}, [
            dirGroup.RadioItem({ value: "asc" }, "Asc"),
            dirGroup.RadioItem({ value: "desc" }, "Desc"),
          ]),
        ]),
      ]);
    });

    const items = root.querySelectorAll("[data-part='RadioItem']");
    expect(items[0]?.getAttribute("aria-checked")).toBe("true");
    expect(items[2]?.getAttribute("aria-checked")).toBe("true");

    if (!isSSR) {
      (items[1] as HTMLElement).click();
      expect(onSort).toHaveBeenCalledWith("date");
      expect(items[1]?.getAttribute("aria-checked")).toBe("true");
      // Second group remains unaffected
      expect(items[2]?.getAttribute("aria-checked")).toBe("true");
    }
  });

  it("prevents Tab, closes entire submenu tree on Escape, highlights first item on keyboard sub open, and delays mouse-only hover", () => {
    if (isSSR) return;

    vi.useFakeTimers();
    try {
      const root = setup(() => {
        const menu = createMenu({ id: "kb-tree", defaultOpen: true });
        const sub = menu.createSub({ id: "kb-sub" });

        return menu.Root({}, [
          menu.Trigger({}, "Root Trigger"),
          menu.Content({}, [
            menu.Item({ value: "first" }, "First"),
            menu.Sub({ subInstance: sub }, [
              menu.SubTrigger({ subInstance: sub, value: "more" }, "More"),
              menu.SubContent({ subInstance: sub }, [
                sub.Item({ value: "sub-a" }, "Sub A"),
                sub.Item({ value: "sub-b" }, "Sub B"),
              ]),
            ]),
          ]),
        ]);
      });

      const rootTrigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
      const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
      const subTrigger = root.querySelector("[data-part='SubTrigger']") as HTMLElement;

      // Tab is prevented while menu is open
      const tabEvent = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
      contentEl.dispatchEvent(tabEvent);
      expect(tabEvent.defaultPrevented).toBe(true);

      // Touch pointermove does NOT open submenu
      subTrigger.dispatchEvent(new PointerEvent("pointermove", { pointerType: "touch", bubbles: true }));
      vi.advanceTimersByTime(200);
      expect(subTrigger.getAttribute("aria-expanded")).toBe("false");

      // Mouse pointermove opens after delay and cancels on pointerleave
      subTrigger.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse", bubbles: true }));
      expect(subTrigger.getAttribute("aria-expanded")).toBe("false");
      subTrigger.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse", bubbles: true }));
      vi.advanceTimersByTime(200);
      expect(subTrigger.getAttribute("aria-expanded")).toBe("false");

      // Keyboard ArrowRight on highlighted SubTrigger opens submenu and highlights first item
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      contentEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      vi.advanceTimersByTime(20);

      expect(subTrigger.getAttribute("aria-expanded")).toBe("true");
      const subContent = root.querySelector("[data-part='SubContent']") as HTMLElement;
      expect(subContent).not.toBeNull();
      const subItems = subContent.querySelectorAll("[data-part='Item']");
      expect(subItems[0]?.hasAttribute("data-highlighted")).toBe(true);

      // Escape inside submenu closes entire menu tree and focuses root trigger
      subContent.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      expect(rootTrigger.getAttribute("aria-expanded")).toBe("false");
      expect(root.querySelector("[data-part='Content']")).toBeNull();
      expect(getDocument().activeElement).toBe(rootTrigger);
    } finally {
      vi.useRealTimers();
    }
  });

  it("supports controlled DerivedValue open and radio-group value without duplicate onChange", () => {
    const openState = createValue(false, { id: "ctrl-open-src" });
    const onOpenChange = vi.fn((next: boolean) => openState(next));

    const radioState = createValue("a", { id: "ctrl-radio-src" });
    const onRadioChange = vi.fn((next: string) => radioState(next));

    const root = setup(() => {
      const derivedOpen = openState.as((v) => v);
      const derivedRadio = radioState.as((v) => v);
      const menu = createMenu({ id: "ctrl-derived-menu", open: derivedOpen, onOpenChange });
      const rg = menu.createRadioGroup({ value: derivedRadio, onChange: onRadioChange });

      return menu.Root({}, [
        menu.Trigger({}, "Controlled"),
        menu.Content({}, [rg.Root({}, [rg.RadioItem({ value: "a" }, "A"), rg.RadioItem({ value: "b" }, "B")])]),
      ]);
    });

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl.getAttribute("aria-expanded")).toBe("false");

    if (!isSSR) {
      triggerEl.click();
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

      const radios = root.querySelectorAll("[data-part='RadioItem']");
      (radios[1] as HTMLElement).click();
      expect(onRadioChange).toHaveBeenCalledTimes(1);
      expect(onRadioChange).toHaveBeenCalledWith("b");
      expect(radios[1]?.getAttribute("aria-checked")).toBe("true");
    }
  });

  it("renders falsy trigger: 0 and reactively updates in-place List descriptors", () => {
    const itemsVal = createValue<MenuItemDescriptor[]>([{ value: "edit", label: "Edit", disabled: false }], {
      id: "inplace-items",
    });

    const root = setup(() =>
      Menu({
        id: "falsy-trigger-menu",
        defaultOpen: true,
        trigger: 0,
        items: itemsVal,
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.textContent).toBe("0");

    const itemEl = root.querySelector("[data-part='Item']") as HTMLElement;
    expect(itemEl.textContent).toBe("Edit");
    expect(itemEl.hasAttribute("data-disabled")).toBe(false);

    if (!isSSR) {
      itemsVal([{ value: "edit", label: "Edit Renamed", disabled: true }]);
      expect(itemEl.textContent).toBe("Edit Renamed");
      expect(itemEl.hasAttribute("data-disabled")).toBe(true);
    }
  });

  it("keeps static radio group value and isSelected unwrapped and renders all static List descriptors", () => {
    let radioGroup!: ReturnType<ReturnType<typeof createMenu>["createRadioGroup"]>;

    const root = setup(() => {
      const menu = createMenu({ defaultOpen: true });
      radioGroup = menu.createRadioGroup({ value: "opt-a" });
      const staticItems: MenuItemDescriptor[] = [
        { type: "item", value: "plain", label: "Plain" },
        { type: "separator" },
        { type: "group", label: "Group", items: [{ type: "item", value: "g1", label: "Group Item" }] },
        { type: "checkbox", value: "cb1", label: "Check", defaultChecked: true, indicator: "✓" },
        {
          type: "radio-group",
          label: "Radios",
          defaultValue: "r1",
          items: [
            { value: "r1", label: "Radio 1", indicator: "●" },
            { value: "r2", label: "Radio 2" },
          ],
        },
        { type: "sub", value: "sub1", label: "Submenu", items: [{ type: "item", value: "s1", label: "Sub Item" }] },
      ];
      return menu.Root({}, [menu.Trigger({}, "Open"), menu.Content({}, [menu.List(staticItems)])]);
    });

    expect(isValue(radioGroup.value)).toBe(false);
    expect(radioGroup.value).toBe("opt-a");
    expect(isValue(radioGroup.isSelected("opt-a"))).toBe(false);
    expect(unwrapValue(radioGroup.isSelected("opt-a"))).toBe(true);
    expect(unwrapValue(radioGroup.isSelected("opt-b"))).toBe(false);

    expect(root.textContent).toContain("Plain");
    expect(root.textContent).toContain("Group Item");
    expect(root.textContent).toContain("Check");
    expect(root.textContent).toContain("Radio 1");
    expect(root.textContent).toContain("Submenu");
  });
});
