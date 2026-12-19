import {
  applyTheme,
  nextThemePreference,
  readThemePreference,
  SITE_THEME_KEY,
} from "./theme.js";

let preference = readThemePreference();
let disposeTheme = applyTheme(preference);

for (const button of document.querySelectorAll("[data-theme-toggle]")) {
  button.addEventListener("click", () => {
    preference = nextThemePreference(preference);
    localStorage.setItem(SITE_THEME_KEY, preference);
    disposeTheme();
    disposeTheme = applyTheme(preference);
  });
}
