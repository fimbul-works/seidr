(() => {
  const STORAGE_KEY = "seidr-color-mode";
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");

  const getMode = () => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark" || stored === "system") return stored;
    } catch {}
    return "system";
  };

  const resolveTheme = (mode) => (mode === "system" ? (mq?.matches ? "dark" : "light") : mode);

  const apply = (mode) => {
    const theme = resolveTheme(mode);
    if (mode === "light" || mode === "dark") {
      document.documentElement.setAttribute("data-theme", theme);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const next = theme === "dark" ? "light" : "dark";
    btn.setAttribute("aria-label", `Switch to ${next} mode`);
    btn.title = `Switch to ${next} mode`;
  };

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "theme-toggle";
  btn.innerHTML =
    '<span class="theme-toggle-sun" aria-hidden="true">☀️</span><span class="theme-toggle-moon" aria-hidden="true">🌙</span>';

  btn.addEventListener("click", () => {
    const next = resolveTheme(getMode()) === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    apply(next);
  });

  mq?.addEventListener?.("change", () => {
    if (getMode() === "system") apply("system");
  });

  apply(getMode());
  document.body.appendChild(btn);
})();
