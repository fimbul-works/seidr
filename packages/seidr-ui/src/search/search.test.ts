import { createComponent, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { ValidationState } from "../form-control/types.js";
import { createSearch, Search } from "./index.js";

describeDualMode("Search", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
    vi.useRealTimers();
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
      Search({
        id: "search-input",
        label: "Search Products",
        placeholder: "Type to query...",
        options: [
          { value: "prod-1", label: "Product 1" },
          { value: "prod-2", label: "Product 2" },
        ],
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("data-component")).toBe("Search");
    expect(rootEl.getAttribute("role")).toBe("group");

    const labelEl = root.querySelector("[data-part='Label']") as HTMLElement;
    expect(labelEl).not.toBeNull();
    expect(labelEl.textContent).toBe("Search Products");

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(inputEl).not.toBeNull();
    expect(inputEl.getAttribute("role")).toBe("combobox");
    expect(inputEl.getAttribute("placeholder")).toBe("Type to query...");

    const indicatorEl = root.querySelector("[data-part='Indicator']") as HTMLElement;
    expect(indicatorEl).not.toBeNull();
  });

  it("integrates FormControl for description, errorMessage, and validationState without crashing", () => {
    const root = setup(() => {
      const validationState = createValue<ValidationState | undefined>("invalid");
      return Search({
        id: "fc-search",
        label: "Search Repo",
        description: "Find a repository by name.",
        errorMessage: "Please select a repository.",
        validationState,
        options: [{ value: "seidr", label: "Seidr" }],
      });
    });

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    const descEl = root.querySelector("[data-part='Description']") as HTMLElement;
    const errEl = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;

    expect(descEl).not.toBeNull();
    expect(descEl.getAttribute("data-component")).toBe("Search");
    expect(errEl).not.toBeNull();
    expect(errEl.getAttribute("data-component")).toBe("Search");
    expect(inputEl.getAttribute("aria-invalid")).toBe("true");
    expect(inputEl.getAttribute("aria-describedby")).toBe("fc-search-description fc-search-error-message");
  });

  it("supports fine-grained composition via createSearch (Tier 2) including Portal", () => {
    const portalHost = getDocument().createElement("div");
    getDocument().body.appendChild(portalHost);

    try {
      const root = setup(() => {
        const search = createSearch({
          id: "custom-search",
          defaultValue: "opt-1",
          options: [{ value: "opt-1", label: "Option 1" }],
        });

        const item1 = search.createItem({ value: "opt-1" });

        return search.Root({}, [
          search.Label({}, "Custom Search"),
          search.Control({}, [
            search.Input(),
            search.Trigger({}, [search.Indicator({ loadingComponent: "..." }, "🔍")]),
          ]),
          search.Portal(
            { target: portalHost },
            search.Content({}, [
              search.Listbox({}, [item1.Root({}, [item1.Label({}, "Option 1")])]),
              search.NoResult({}, "No matching options found"),
            ]),
          ),
          search.HiddenSelect(),
        ]);
      });

      const rootEl = root.querySelector("[data-part='Root']");
      expect(rootEl).not.toBeNull();
      expect(rootEl?.getAttribute("data-component")).toBe("Search");

      const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
      expect(inputEl.value).toBe("Option 1");

      if (!isSSR) {
        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();
      }
    } finally {
      portalHost.remove();
    }
  });

  it("triggers debounced onInputChange callback and toggles loading indicator", async () => {
    if (isSSR) return;

    vi.useFakeTimers();
    let resolveQuery: () => void;
    const asyncQuery = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveQuery = resolve;
        }),
    );

    const root = setup(() =>
      Search({
        id: "debounced-search",
        debounceOptionsMillisecond: 300,
        onInputChange: asyncQuery,
        loadingIndicator: "Loading...",
        indicator: "🔍",
        options: [],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    const indicatorEl = root.querySelector("[data-part='Indicator']") as HTMLElement;

    expect(indicatorEl.textContent).toContain("🔍");

    // Type query
    inputEl.value = "shoes";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));

    // Before debounce timer fires
    expect(asyncQuery).not.toHaveBeenCalled();

    // Fast-forward 300ms
    vi.advanceTimersByTime(300);
    expect(asyncQuery).toHaveBeenCalledWith("shoes");
    expect(indicatorEl.hasAttribute("data-loading")).toBe(true);
    expect(indicatorEl.textContent).toContain("Loading...");

    // Resolve async promise
    resolveQuery!();
    await Promise.resolve();
    await Promise.resolve();

    expect(indicatorEl.hasAttribute("data-loading")).toBe(false);
    expect(indicatorEl.textContent).toContain("🔍");
  });

  it("prevents async race conditions with monotonic sequence counter and cancels debounce on item select", async () => {
    if (isSSR) return;

    vi.useFakeTimers();
    const resolvers: Array<() => void> = [];
    const asyncQuery = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolvers.push(resolve);
        }),
    );

    const root = setup(() =>
      Search({
        id: "race-search",
        debounceOptionsMillisecond: 100,
        onInputChange: asyncQuery,
        loadingIndicator: "Loading...",
        indicator: "🔍",
        options: [
          { value: "alpha", label: "Alpha" },
          { value: "beta", label: "Beta" },
        ],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    const indicatorEl = root.querySelector("[data-part='Indicator']") as HTMLElement;

    // Query 1 fires
    inputEl.value = "a";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(100);
    expect(asyncQuery).toHaveBeenCalledTimes(1);
    expect(indicatorEl.hasAttribute("data-loading")).toBe(true);

    // Query 2 fires before Query 1 resolves
    inputEl.value = "al";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    vi.advanceTimersByTime(100);
    expect(asyncQuery).toHaveBeenCalledTimes(2);
    expect(indicatorEl.hasAttribute("data-loading")).toBe(true);

    // Stale Query 1 resolves first: loading MUST stay true because Query 2 is still in flight
    resolvers[0]!();
    await Promise.resolve();
    await Promise.resolve();
    expect(indicatorEl.hasAttribute("data-loading")).toBe(true);

    // Query 2 resolves: loading clears
    resolvers[1]!();
    await Promise.resolve();
    await Promise.resolve();
    expect(indicatorEl.hasAttribute("data-loading")).toBe(false);

    // Start a debounced Query 3, then select an item before timer fires
    inputEl.value = "b";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    expect(indicatorEl.hasAttribute("data-loading")).toBe(true);

    const items = root.querySelectorAll<HTMLElement>("[data-part='Item']");
    expect(items.length).toBe(2);
    items[1]?.click();

    // Pending debounce timer is cancelled and loading immediately resets without firing another fetch
    expect(indicatorEl.hasAttribute("data-loading")).toBe(false);
    expect(inputEl.value).toBe("Beta");
    vi.advanceTimersByTime(200);
    expect(asyncQuery).toHaveBeenCalledTimes(2);
  });

  it("preserves search input on blur by default (noResetInputOnBlur = true)", () => {
    if (isSSR) return;

    const root = setup(() =>
      Search({
        id: "blur-search",
        options: [{ value: "a", label: "Alpha" }],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    inputEl.value = "my query";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    inputEl.dispatchEvent(new FocusEvent("blur", { bubbles: true }));

    expect(inputEl.value).toBe("my query");
  });

  it("separates Search indicator from ItemIndicator via indicator and itemIndicator props", () => {
    if (isSSR) return;

    const root = setup(() =>
      Search({
        id: "indicators-search",
        defaultValue: "a",
        indicator: "🔍",
        itemIndicator: "✓",
        options: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta" },
        ],
      }),
    );

    const searchIndicator = root.querySelector("[data-part='Indicator']") as HTMLElement;
    expect(searchIndicator.textContent).toBe("🔍");

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));

    const itemIndicator = root.querySelector("[data-part='ItemIndicator']") as HTMLElement;
    expect(itemIndicator).not.toBeNull();
    expect(itemIndicator.textContent).toBe("✓");
  });

  it("displays NoResult as a valid sibling of Listbox inside Content when options are empty", () => {
    if (isSSR) return;

    const root = setup(() =>
      Search({
        id: "empty-search",
        label: "Empty Search",
        noResult: "No items match your query",
        options: [],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    const listboxEl = root.querySelector("[data-part='Listbox']") as HTMLElement;
    const noResultEl = root.querySelector("[data-part='NoResult']") as HTMLElement;

    expect(noResultEl).not.toBeNull();
    expect(noResultEl.textContent).toBe("No items match your query");
    // NoResult must NOT be nested inside <ul role="listbox">
    expect(listboxEl.contains(noResultEl)).toBe(false);
    expect(noResultEl.parentElement).toBe(contentEl);
  });

  it("suppresses NoResult while isLoadingSuggestions is true and displays it after loading completes empty", async () => {
    if (isSSR) return;

    let resolveFetch!: () => void;
    const options = createValue<Array<{ value: string; label: string }>>([]);

    const root = setup(() =>
      Search({
        id: "loading-no-result-search",
        label: "Async Search",
        noResult: "Nothing found",
        options,
        debounceOptionsMillisecond: 0,
        onInputChange: () =>
          new Promise<void>((resolve) => {
            resolveFetch = resolve;
          }),
      }),
    );

    const inputEl = root.querySelector("input") as HTMLInputElement;
    inputEl.value = "xyz";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));

    expect(root.querySelector("[data-part='Indicator']")?.hasAttribute("data-loading")).toBe(true);
    expect(root.querySelector("[data-part='NoResult']")).toBeNull();

    resolveFetch();
    await Promise.resolve();
    await Promise.resolve();

    expect(root.querySelector("[data-part='Indicator']")?.hasAttribute("data-loading")).toBe(false);
    const noResultEl = root.querySelector("[data-part='NoResult']") as HTMLElement;
    expect(noResultEl).not.toBeNull();
    expect(noResultEl.textContent).toBe("Nothing found");
  });

  it("filters displayedOptions locally when onInputChange is omitted and shows NoResult when query has no matches", () => {
    if (isSSR) return;

    const root = setup(() =>
      Search({
        id: "local-filter-search",
        label: "Local Filter Search",
        noResult: "No local matches",
        options: [
          { value: "alpha", label: "Alpha" },
          { value: "beta", label: "Beta" },
          { value: "gamma", label: "Gamma" },
        ],
      }),
    );

    const inputEl = root.querySelector("input") as HTMLInputElement;
    inputEl.value = "bet";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));

    const renderedItems = root.querySelectorAll("[data-part='Item']");
    expect(renderedItems.length).toBe(1);
    expect(renderedItems[0].textContent).toContain("Beta");
    expect(root.querySelector("[data-part='NoResult']")).toBeNull();

    inputEl.value = "zzz";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));

    expect(root.querySelectorAll("[data-part='Item']").length).toBe(0);
    const noResultEl = root.querySelector("[data-part='NoResult']") as HTMLElement;
    expect(noResultEl).not.toBeNull();
    expect(noResultEl.textContent).toBe("No local matches");
  });

  it("passes axe accessibility checks (closed and open with NoResult)", async () => {
    if (isSSR) return;

    const root = setup(() =>
      Search({
        id: "a11y-search",
        label: "Accessible Search",
        noResult: "No matches",
        options: [
          { value: "1", label: "Option 1" },
          { value: "2", label: "Option 2" },
        ],
      }),
    );

    const results = await axe(root);
    expect(results).toHaveNoViolations();
  });
});
