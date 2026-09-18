(function initTheme() {
  const STORAGE_KEY = "care2match-theme";
  const html = document.documentElement;

  // Apply saved theme immediately (call this as early as possible)
  const saved = localStorage.getItem(STORAGE_KEY);
  const initial = saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  html.setAttribute("data-theme", initial);

  function createThemeToggleMarkup(mode) {
    return mode === "dark"
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
  }

  function setTheme(mode) {
    html.setAttribute("data-theme", mode);
    localStorage.setItem(STORAGE_KEY, mode);
    const toggle = document.querySelector("[data-theme-toggle]");
    if (toggle) {
      toggle.innerHTML = createThemeToggleMarkup(mode);
      toggle.setAttribute(
        "aria-label",
        mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
    }
  }

  // Ensure icon matches current theme
  const current = html.getAttribute("data-theme") || initial;
  setTheme(current);

  // Click handler for toggle button
  document.addEventListener("DOMContentLoaded", function () {
    const toggle = document.querySelector("[data-theme-toggle]");
    if (!toggle) return;

    toggle.addEventListener("click", function () {
      const mode = html.getAttribute("data-theme") || "light";
      const next = mode === "dark" ? "light" : "dark";
      setTheme(next);
    });
  });
})();