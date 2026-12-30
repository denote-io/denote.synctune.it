import {
  describeResults,
  matchesPlugin,
  readFilters,
  writeFilters,
} from "./plugin-filter.js";
import "./theme-choice.js";

const form = document.querySelector("[data-plugin-filter]");
const status = document.querySelector("[data-plugin-status]");
const empty = document.querySelector("[data-plugin-empty]");
const { q, category, installable } = form.elements;
const groups = [...document.querySelectorAll("[data-plugin-group]")];
const plugins = [...document.querySelectorAll("[data-plugin]")].map((element) => ({
  element,
  category: element.dataset.category,
  released: element.dataset.released === "true",
  search: element.dataset.search,
}));

function restore() {
  const filters = readFilters(location.search, [...category].map((option) => option.value));
  q.value = filters.query;
  category.value = filters.category;
  installable.checked = filters.installable;
  render();
}

function render() {
  const filters = { query: q.value, category: category.value, installable: installable.checked };
  let count = 0;
  for (const plugin of plugins) {
    const visible = matchesPlugin(plugin, filters);
    plugin.element.hidden = !visible;
    if (visible) count += 1;
  }
  for (const group of groups) {
    group.hidden = !group.querySelector("[data-plugin]:not([hidden])");
  }
  empty.hidden = count > 0;
  status.textContent = describeResults(count, plugins.length);
  return filters;
}

function update() {
  const filters = render();
  history.replaceState(null, "", `${location.pathname}${writeFilters(filters)}`);
}

form.addEventListener("input", update);
form.addEventListener("submit", (event) => event.preventDefault());
document.querySelector("[data-plugin-clear]").addEventListener("click", () => {
  form.reset();
  update();
  q.focus();
});
addEventListener("popstate", restore);

form.hidden = false;
restore();
// Showing the controls moves the list, so return to a linked plugin.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
