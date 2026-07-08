// Applies the saved (or OS-preferred) theme before first paint, so returning
// dark-mode users never see a light flash. Loaded beforeInteractive.
(function () {
  try {
    var stored = localStorage.getItem("stadiumiq.theme.v1");
    var theme =
      stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  } catch {
    /* storage blocked — default light theme still renders */
  }
})();
