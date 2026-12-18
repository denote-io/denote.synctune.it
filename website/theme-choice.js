import { applyTheme, readThemePreference, SITE_THEME_KEY } from "./theme.js";

let disposeTheme = applyTheme(readThemePreference());

for (const button of document.querySelectorAll("[data-theme-choice]")) {
  button.addEventListener("click", () => {
    const preference = button.getAttribute("data-theme-choice");
    if (!["light", "dark", "system"].includes(preference)) return;
    localStorage.setItem(SITE_THEME_KEY, preference);
    disposeTheme();
    disposeTheme = applyTheme(preference);
  });
}
