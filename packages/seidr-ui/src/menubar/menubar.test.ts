import {
  createComponent,
  createRef,
  createValue,
  isValue,
  mount,
  type SeidrChild,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMenubar, Menubar, type MenubarMenuDescriptor } from "./index.js";
import { MenubarMenu } from "./menubar-menu.js";

describeDualMode("Menubar", ({ getDocument, isSSR }) => {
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
      Menubar({
        id: "test-menubar",
        menus: [
          {
            value: "file",
            trigger: "File",
            items: [
              { value: "new", label: "New Window" },
              { value: "open", label: "Open File" },
            ],
          },
          {
            value: "edit",
            trigger: "Edit",
            items: [
              { value: "undo", label: "Undo" },
              { value: "redo", label: "Redo" },
            ],
          },
        ],
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("role")).toBe("menubar");
    expect(rootEl.getAttribute("aria-orientation")).toBe("horizontal");
    expect(rootEl.getAttribute("data-component")).toBe("Menubar");

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    expect(triggers.length).toBe(2);

    const trigger1 = triggers[0] as HTMLElement;
    expect(trigger1.getAttribute("role")).toBe("menuitem");
    expect(trigger1.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger1.getAttribute("aria-expanded")).toBe("false");
    expect(trigger1.textContent).toBe("File");
    expect(String(trigger1.getAttribute("tabindex"))).toBe("0");

    const trigger2 = triggers[1] as HTMLElement;
    expect(trigger2.getAttribute("role")).toBe("menuitem");
    expect(trigger2.textContent).toBe("Edit");
    expect(String(trigger2.getAttribute("tabindex"))).toBe("-1");

    if (!isSSR) {
      expect(root.querySelector("[data-part='Content']")).toBeNull();
    }
  });

  it("supports fine-grained composition via createMenubar (Tier 2)", () => {
    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "custom-mb" });
      const fileMenu = menubarInstance.createMenu("file");
      const editMenu = menubarInstance.createMenu("edit");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "Custom File"),
          fileMenu.Content({}, [fileMenu.Item({ value: "new" }, "New"), fileMenu.Item({ value: "exit" }, "Exit")]),
        ]),
        menubarInstance.Menu({ value: "edit" }, [
          editMenu.Trigger({}, "Custom Edit"),
          editMenu.Content({}, [editMenu.Item({ value: "cut" }, "Cut")]),
        ]),
      ]);
    });

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    expect(triggers.length).toBe(2);
    expect(triggers[0]?.textContent).toBe("Custom File");
    expect(triggers[1]?.textContent).toBe("Custom Edit");
  });

  it("opens menu on trigger click and closes on subsequent click", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "click-mb" });
      const fileMenu = menubarInstance.createMenu("file");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [fileMenu.Item({ value: "new" }, "New")]),
        ]),
      ]);
    });

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);

    // Click to open
    trigger.click();
    expect(unwrapValue(menubarInstance.isOpen)).toBe(true);
    expect(unwrapValue(menubarInstance.value)).toBe("file");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    const content = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(content).not.toBeNull();
    expect(content.getAttribute("role")).toBe("menu");

    // Click again to close
    trigger.click();
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);
    expect(unwrapValue(menubarInstance.value)).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("handles roving tabindex keyboard navigation across triggers (ArrowRight / ArrowLeft / Home / End)", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "roving-mb" });
      const fileMenu = menubarInstance.createMenu("file");
      const editMenu = menubarInstance.createMenu("edit");
      const viewMenu = menubarInstance.createMenu("view");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [fileMenu.Trigger({}, "File")]),
        menubarInstance.Menu({ value: "edit" }, [editMenu.Trigger({}, "Edit")]),
        menubarInstance.Menu({ value: "view" }, [viewMenu.Trigger({}, "View")]),
      ]);
    });

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    const tFile = triggers[0] as HTMLElement;
    const tEdit = triggers[1] as HTMLElement;
    const tView = triggers[2] as HTMLElement;

    expect(tFile.getAttribute("tabindex")).toBe("0");
    expect(tEdit.getAttribute("tabindex")).toBe("-1");
    expect(tView.getAttribute("tabindex")).toBe("-1");

    // ArrowRight moves focus to Edit
    tFile.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(menubarInstance.activeTrigger()).toBe("edit");
    expect(tFile.getAttribute("tabindex")).toBe("-1");
    expect(tEdit.getAttribute("tabindex")).toBe("0");

    // ArrowRight moves focus to View
    tEdit.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(menubarInstance.activeTrigger()).toBe("view");
    expect(tView.getAttribute("tabindex")).toBe("0");

    // ArrowRight loops back to File
    tView.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(menubarInstance.activeTrigger()).toBe("file");
    expect(tFile.getAttribute("tabindex")).toBe("0");

    // ArrowLeft loops back to View
    tFile.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(menubarInstance.activeTrigger()).toBe("view");
    expect(tView.getAttribute("tabindex")).toBe("0");

    // Home jumps to File
    tView.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(menubarInstance.activeTrigger()).toBe("file");
    expect(tFile.getAttribute("tabindex")).toBe("0");

    // End jumps to View
    tFile.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(menubarInstance.activeTrigger()).toBe("view");
    expect(tView.getAttribute("tabindex")).toBe("0");
  });

  it("opens menu and focuses on ArrowDown / ArrowUp", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "arrow-open-mb" });
      const fileMenu = menubarInstance.createMenu("file");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [
            fileMenu.Item({ value: "item1" }, "First Item"),
            fileMenu.Item({ value: "item2" }, "Second Item"),
          ]),
        ]),
      ]);
    });

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;

    // ArrowDown opens menu
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(unwrapValue(menubarInstance.isOpen)).toBe(true);
    expect(unwrapValue(menubarInstance.value)).toBe("file");

    const content = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(content).not.toBeNull();
  });

  it("switches menus seamlessly on hover when any menu is open", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "hover-switch-mb" });
      const fileMenu = menubarInstance.createMenu("file");
      const editMenu = menubarInstance.createMenu("edit");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [fileMenu.Item({ value: "f1" }, "File Item")]),
        ]),
        menubarInstance.Menu({ value: "edit" }, [
          editMenu.Trigger({}, "Edit"),
          editMenu.Content({}, [editMenu.Item({ value: "e1" }, "Edit Item")]),
        ]),
      ]);
    });

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    const tFile = triggers[0] as HTMLElement;
    const tEdit = triggers[1] as HTMLElement;

    // When closed, hovering does not open
    tEdit.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);

    // Open File menu via click
    tFile.click();
    expect(unwrapValue(menubarInstance.isOpen)).toBe(true);
    expect(unwrapValue(menubarInstance.value)).toBe("file");
    expect(root.textContent).toContain("File Item");

    // Hover over Edit menu trigger -> switches immediately to Edit!
    tEdit.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    expect(unwrapValue(menubarInstance.isOpen)).toBe(true);
    expect(unwrapValue(menubarInstance.value)).toBe("edit");
    expect(root.textContent).toContain("Edit Item");
  });

  it("switches active menus on ArrowRight / ArrowLeft inside open dropdowns", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "key-switch-mb" });
      const fileMenu = menubarInstance.createMenu("file");
      const editMenu = menubarInstance.createMenu("edit");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [fileMenu.Item({ value: "f1" }, "File Item")]),
        ]),
        menubarInstance.Menu({ value: "edit" }, [
          editMenu.Trigger({}, "Edit"),
          editMenu.Content({}, [editMenu.Item({ value: "e1" }, "Edit Item")]),
        ]),
      ]);
    });

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    const tFile = triggers[0] as HTMLElement;

    tFile.click();
    expect(unwrapValue(menubarInstance.value)).toBe("file");

    const content = root.querySelector("[data-part='Content']") as HTMLElement;
    content.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));

    expect(unwrapValue(menubarInstance.value)).toBe("edit");

    const editContent = root.querySelector("[data-part='Content']") as HTMLElement;
    editContent.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));

    expect(unwrapValue(menubarInstance.value)).toBe("file");
  });

  it("closes menubar on Escape and outside pointer interaction", async () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "escape-mb" });
      const fileMenu = menubarInstance.createMenu("file");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [fileMenu.Item({ value: "f1" }, "File Item")]),
        ]),
      ]);
    });

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
    trigger.click();
    expect(unwrapValue(menubarInstance.isOpen)).toBe(true);

    const content = root.querySelector("[data-part='Content']") as HTMLElement;
    content.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);

    // Outside pointer interaction
    trigger.click();
    expect(unwrapValue(menubarInstance.isOpen)).toBe(true);

    // Wait for pointerdown listener in useInteractOutside
    await new Promise((resolve) => setTimeout(resolve, 10));

    const outsideTarget = getDocument().createElement("button");
    getDocument().body.appendChild(outsideTarget);

    outsideTarget.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);

    outsideTarget.remove();
  });

  it("executes onSelect and closes menubar on item selection", () => {
    if (isSSR) return;

    const onSelectAction = vi.fn();
    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "select-mb" });
      const fileMenu = menubarInstance.createMenu("file");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [fileMenu.Item({ value: "act", onSelect: onSelectAction }, "Perform Action")]),
        ]),
      ]);
    });

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
    trigger.click();

    const item = root.querySelector("[data-part='Item']") as HTMLElement;
    item.click();

    expect(onSelectAction).toHaveBeenCalled();
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);
  });

  it("supports CheckboxItem, RadioGroup, and Submenus in Menubar", () => {
    if (isSSR) return;

    const checkedVal = createValue<boolean>(false);
    const radioVal = createValue<string>("1");
    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "compound-mb" });
      const viewMenu = menubarInstance.createMenu("view");
      const sub = viewMenu.createSub();
      const radioGroup = viewMenu.createRadioGroup({
        value: radioVal,
        onChange: (v) => radioVal(v),
      });

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "view" }, [
          viewMenu.Trigger({}, "View"),
          viewMenu.Content({}, [
            viewMenu.CheckboxItem(
              {
                value: "chk",
                checked: checkedVal,
                onChange: (c) => checkedVal(c),
              },
              "Toggle Grid",
            ),
            radioGroup.Root({}, [
              radioGroup.Item({ value: "1" }, "Option 1"),
              radioGroup.Item({ value: "2" }, "Option 2"),
            ]),
            viewMenu.Sub({ subInstance: sub }, [
              viewMenu.SubTrigger({ subInstance: sub, value: "more" }, "More >"),
              viewMenu.SubContent({ subInstance: sub }, [sub.Item({ value: "deep" }, "Deep Action")]),
            ]),
          ]),
        ]),
      ]);
    });

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
    trigger.click();

    const checkbox = root.querySelector("[data-part='CheckboxItem']") as HTMLElement;
    expect(checkbox.getAttribute("aria-checked")).toBe("false");
    checkbox.click();
    expect(checkedVal()).toBe(true);

    const radioItems = root.querySelectorAll("[data-part='RadioItem']");
    expect(radioItems[0]?.getAttribute("aria-checked")).toBe("true");
    (radioItems[1] as HTMLElement).click();
    expect(radioVal()).toBe("2");
  });

  it("should have no accessibility violations (axe)", async () => {
    if (isSSR) return;

    const root = setup(() =>
      Menubar({
        id: "a11y-mb",
        menus: [
          {
            value: "file",
            trigger: "File",
            items: [
              { value: "save", label: "Save" },
              { value: "export", label: "Export" },
            ],
          },
          {
            value: "edit",
            trigger: "Edit",
            items: [{ value: "undo", label: "Undo" }],
          },
        ],
      }),
    );

    const results = await axe(root);
    expect(results).toHaveNoViolations();
  });

  it("opens submenu on ArrowRight when SubTrigger is highlighted and closes submenu on ArrowLeft without switching top-level menu", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;
    let fileMenu!: ReturnType<typeof menubarInstance.createMenu>;
    let sub!: ReturnType<typeof fileMenu.createSub>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "submenu-nav-mb" });
      fileMenu = menubarInstance.createMenu("file");
      const editMenu = menubarInstance.createMenu("edit");
      sub = fileMenu.createSub();

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [
            fileMenu.Item({ value: "new" }, "New"),
            fileMenu.Sub({ subInstance: sub }, [
              fileMenu.SubTrigger({ subInstance: sub, value: "recent" }, "Recent"),
              fileMenu.SubContent({ subInstance: sub }, [
                sub.Item({ value: "doc1" }, "Doc 1"),
                sub.Item({ value: "doc2" }, "Doc 2"),
              ]),
            ]),
          ]),
        ]),
        menubarInstance.Menu({ value: "edit" }, [
          editMenu.Trigger({}, "Edit"),
          editMenu.Content({}, [editMenu.Item({ value: "undo" }, "Undo")]),
        ]),
      ]);
    });

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    (triggers[0] as HTMLElement).click();
    expect(unwrapValue(menubarInstance.value)).toBe("file");

    const fileContent = root.querySelector("[data-part='Content']") as HTMLElement;
    // Highlight the submenu trigger
    fileMenu.highlightItem("recent");
    expect(fileMenu.highlightedValue()).toBe("recent");

    // ArrowRight on SubTrigger should open submenu, NOT switch to Edit
    const subTrigger = root.querySelector("[data-part='SubTrigger']") as HTMLElement;
    subTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(unwrapValue(menubarInstance.value)).toBe("file");
    expect(unwrapValue(sub.isOpen)).toBe(true);

    const subContent = root.querySelector("[data-part='SubContent']") as HTMLElement;
    expect(subContent).not.toBeNull();

    // ArrowLeft inside SubContent should close ONLY the submenu, NOT switch to Edit
    const subItem = subContent.querySelector("[data-part='Item']") as HTMLElement;
    subItem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(unwrapValue(sub.isOpen)).toBe(false);
    expect(unwrapValue(menubarInstance.value)).toBe("file");

    // ArrowRight on a normal item switches to Edit
    fileMenu.highlightItem("new");
    const newItem = fileContent.querySelector("[data-part='Item']") as HTMLElement;
    newItem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(unwrapValue(menubarInstance.value)).toBe("edit");
  });

  it("opens menu with first item focused on ArrowDown and last item focused on ArrowUp", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;
    let fileMenu!: ReturnType<typeof menubarInstance.createMenu>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "arrow-focus-mb" });
      fileMenu = menubarInstance.createMenu("file");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [
            fileMenu.Item({ value: "first" }, "First"),
            fileMenu.Item({ value: "middle" }, "Middle"),
            fileMenu.Item({ value: "last" }, "Last"),
          ]),
        ]),
      ]);
    });

    const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;

    // ArrowDown -> opens and highlights first item
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(unwrapValue(menubarInstance.value)).toBe("file");
    expect(fileMenu.highlightedValue()).toBe("first");

    menubarInstance.closeMenu();
    expect(fileMenu.highlightedValue()).toBeNull();

    // ArrowUp -> opens and highlights last item
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(unwrapValue(menubarInstance.value)).toBe("file");
    expect(fileMenu.highlightedValue()).toBe("last");
  });

  it("skips disabled menus (static and reactive) during navigation, click, and hover", () => {
    if (isSSR) return;

    const editDisabled = createValue<boolean>(true);
    let menubarInstance!: ReturnType<typeof createMenubar>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "disabled-mb" });
      const fileMenu = menubarInstance.createMenu("file");
      const editMenu = menubarInstance.createMenu("edit", { disabled: editDisabled });
      const viewMenu = menubarInstance.createMenu("view");

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [fileMenu.Item({ value: "f1" }, "F1")]),
        ]),
        menubarInstance.Menu({ value: "edit" }, [
          editMenu.Trigger({}, "Edit"),
          editMenu.Content({}, [editMenu.Item({ value: "e1" }, "E1")]),
        ]),
        menubarInstance.Menu({ value: "view" }, [
          viewMenu.Trigger({}, "View"),
          viewMenu.Content({}, [viewMenu.Item({ value: "v1" }, "V1")]),
        ]),
      ]);
    });

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    const tFile = triggers[0] as HTMLButtonElement;
    const tEdit = triggers[1] as HTMLButtonElement;
    const tView = triggers[2] as HTMLButtonElement;

    expect(tEdit.disabled).toBe(true);
    expect(tEdit.hasAttribute("data-disabled")).toBe(true);

    // ArrowRight from File skips disabled Edit and lands on View
    tFile.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(menubarInstance.activeTrigger()).toBe("view");

    // Clicking disabled Edit does not open it
    tEdit.click();
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);

    // Opening File and hovering disabled Edit does NOT switch to Edit
    tFile.click();
    expect(unwrapValue(menubarInstance.value)).toBe("file");
    tEdit.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    expect(unwrapValue(menubarInstance.value)).toBe("file");

    // Re-enabling Edit reactively allows opening and switching to it
    editDisabled(false);
    expect(tEdit.disabled).toBe(false);
    tEdit.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    expect(unwrapValue(menubarInstance.value)).toBe("edit");

    // Disabling Edit while open closes it and reconciles activeTrigger
    editDisabled(true);
    expect(unwrapValue(menubarInstance.isOpen)).toBe(false);
    expect(menubarInstance.activeTrigger()).not.toBe("edit");
    expect(tView.getAttribute("tabindex") === "0" || tFile.getAttribute("tabindex") === "0").toBe(true);
  });

  it("supports controlled value: null and read-only DerivedValue without mutating or crashing", () => {
    if (isSSR) return;

    const source = createValue<string | null>(null);
    const derivedValue = source.as((v) => v);
    const onValueChange = vi.fn((next: string | null) => {
      source(next);
    });

    const root = setup(() =>
      Menubar({
        id: "controlled-mb",
        value: derivedValue,
        defaultValue: "file",
        onValueChange,
        menus: [
          { value: "file", trigger: "File", items: [{ value: "new", label: "New" }] },
          { value: "edit", trigger: "Edit", items: [{ value: "undo", label: "Undo" }] },
        ],
      }),
    );

    // value: null should NOT fall back to defaultValue: "file"
    expect(root.querySelector("[data-part='Content']")).toBeNull();

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    (triggers[0] as HTMLElement).click();
    expect(onValueChange).toHaveBeenCalledWith("file");
    expect(root.querySelector("[data-part='Content']")).not.toBeNull();

    (triggers[0] as HTMLElement).click();
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(root.querySelector("[data-part='Content']")).toBeNull();
  });

  it("resets previous menu highlight and closes open submenus when switching menus", () => {
    if (isSSR) return;

    let menubarInstance!: ReturnType<typeof createMenubar>;
    let fileMenu!: ReturnType<typeof menubarInstance.createMenu>;
    let sub!: ReturnType<typeof fileMenu.createSub>;

    const root = setup(() => {
      menubarInstance = createMenubar({ id: "cleanup-switch-mb" });
      fileMenu = menubarInstance.createMenu("file");
      const editMenu = menubarInstance.createMenu("edit");
      sub = fileMenu.createSub();

      return menubarInstance.Root({}, [
        menubarInstance.Menu({ value: "file" }, [
          fileMenu.Trigger({}, "File"),
          fileMenu.Content({}, [
            fileMenu.Sub({ subInstance: sub }, [
              fileMenu.SubTrigger({ subInstance: sub, value: "recent" }, "Recent"),
              fileMenu.SubContent({ subInstance: sub }, [sub.Item({ value: "doc1" }, "Doc 1")]),
            ]),
          ]),
        ]),
        menubarInstance.Menu({ value: "edit" }, [
          editMenu.Trigger({}, "Edit"),
          editMenu.Content({}, [editMenu.Item({ value: "undo" }, "Undo")]),
        ]),
      ]);
    });

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    (triggers[0] as HTMLElement).click();
    fileMenu.highlightItem("recent");
    sub.open();
    expect(unwrapValue(sub.isOpen)).toBe(true);

    // Switch to Edit menu
    menubarInstance.openMenu("edit");
    expect(unwrapValue(menubarInstance.value)).toBe("edit");
    expect(fileMenu.highlightedValue()).toBeNull();
    expect(unwrapValue(sub.isOpen)).toBe(false);
  });

  it("updates Tier-1 List descriptors reactively, cleans up removed menus, and preserves falsy trigger 0", () => {
    if (isSSR) return;

    const menusState = createValue<MenubarMenuDescriptor[]>([
      {
        value: "zero",
        trigger: 0,
        items: [
          {
            type: "radio-group",
            defaultValue: "a",
            items: [{ value: "a", label: "Alpha" }],
          },
        ],
      },
      {
        value: "edit",
        trigger: "Edit",
        items: [{ value: "undo", label: "Undo" }],
      },
    ]);

    const root = setup(() =>
      Menubar({
        id: "reactive-list-mb",
        className: "custom-root-class",
        rootProps: { title: "App Menubar" },
        menus: menusState,
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl.classList.contains("custom-root-class")).toBe(true);
    expect(rootEl.getAttribute("title")).toBe("App Menubar");

    const triggers = root.querySelectorAll("[data-part='Trigger']");
    expect(triggers.length).toBe(2);
    expect(triggers[0]?.textContent).toBe("0");

    // Open menu and verify declarative radio-group carries data-component="Menubar"
    (triggers[0] as HTMLElement).click();
    const radioGroup = root.querySelector("[data-part='RadioGroup']") as HTMLElement;
    expect(radioGroup).not.toBeNull();
    expect(radioGroup.getAttribute("data-component")).toBe("Menubar");

    // Update descriptor in-place (trigger text + disabled)
    menusState([
      {
        value: "zero",
        trigger: "Zero Updated",
        disabled: true,
        items: [],
      },
      {
        value: "edit",
        trigger: "Edit",
        items: [{ value: "undo", label: "Undo" }],
      },
    ]);
    expect(triggers[0]?.textContent).toBe("Zero Updated");
    expect((triggers[0] as HTMLButtonElement).disabled).toBe(true);

    // Dynamically remove first menu -> cleans up registration
    menusState([{ value: "edit", trigger: "Edit", items: [{ value: "undo", label: "Undo" }] }]);
    const remainingTriggers = root.querySelectorAll("[data-part='Trigger']");
    expect(remainingTriggers.length).toBe(1);
    expect(remainingTriggers[0]?.textContent).toBe("Edit");
    expect(remainingTriggers[0]?.getAttribute("tabindex")).toBe("0");
  });

  it("forwards refs on Root and Trigger and clears them to null on unmount", () => {
    if (isSSR) return;

    const rootUserRef = createRef<HTMLDivElement>();
    const triggerUserRef = createRef<HTMLButtonElement>();

    setup(() => {
      const mb = createMenubar({ id: "ref-mb" });
      const file = mb.createMenu("file");
      return mb.Root({ ref: rootUserRef }, [
        mb.Menu({ value: "file" }, [file.Trigger({ ref: triggerUserRef }, "File")]),
      ]);
    });

    expect(rootUserRef()).toBeInstanceOf(HTMLElement);
    expect(triggerUserRef()).toBeInstanceOf(HTMLButtonElement);

    unmount();
    expect(rootUserRef()).toBeNull();
    expect(triggerUserRef()).toBeNull();
  });

  it("portals menu content via Option A Portal without mutating portalTarget", () => {
    if (isSSR) return;

    const portalHost = getDocument().createElement("div");
    getDocument().body.appendChild(portalHost);

    try {
      const root = setup(() =>
        Menubar({
          id: "portal-mb",
          portal: true,
          portalTarget: portalHost,
          menus: [
            {
              value: "file",
              trigger: "File",
              items: [{ value: "new", label: "New File" }],
            },
          ],
        }),
      );

      const trigger = root.querySelector("[data-part='Trigger']") as HTMLElement;
      trigger.click();

      expect(root.querySelector("[data-part='Content']")).toBeNull();
      expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();
      expect(portalHost.textContent).toContain("New File");
    } finally {
      portalHost.remove();
    }
  });

  it("throws SeidrError when MenubarMenu is called without an instance", () => {
    expect(() => MenubarMenu({ value: "file" })).toThrow(SeidrError);
  });

  it("keeps static controlled value and isOpen unwrapped while writable Value stays derived", () => {
    let staticOpen!: ReturnType<typeof createMenubar>;
    let staticClosed!: ReturnType<typeof createMenubar>;
    let writable!: ReturnType<typeof createMenubar>;
    const source = createValue<string | null>("file");

    setup(() => {
      staticOpen = createMenubar({ value: "file" });
      staticClosed = createMenubar({ value: null });
      writable = createMenubar({ value: source });
      return staticOpen.Root({}, []);
    });

    expect(isValue(staticOpen.value)).toBe(false);
    expect(staticOpen.value).toBe("file");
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
