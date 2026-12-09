const STORAGE_KEY = "bytebeat-tiny-theme";

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* Storage may be unavailable in private contexts. */ }
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function applyTheme(theme) {
  const nextTheme = theme === "light" ? "light" : "dark";
  const root = document.documentElement;
  root.dataset.theme = "baseline";
  root.dataset.themeMode = nextTheme;
  const toggle = document.querySelector("#theme-toggle");
  const icon = toggle?.querySelector(".theme-icon");
  const label = nextTheme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  if (icon) icon.textContent = nextTheme === "dark" ? "☼" : "☾";
  if (toggle) {
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
  try { localStorage.setItem(STORAGE_KEY, nextTheme); } catch { /* Ignore unavailable storage. */ }
}

export function initializeTheme() {
  applyTheme(getInitialTheme());
  document.querySelector("#theme-toggle")?.addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.themeMode === "dark" ? "light" : "dark");
  });
}

// Keep theme controls available even if the editor's CDN modules fail to load.
initializeTheme();
