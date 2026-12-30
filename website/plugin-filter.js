/** Lowercase words without accents, so "Résumé" and "resume" match. */
function words(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Every word of the query must start a word of the plugin's search text, in any order. */
export function matchesPlugin(plugin, { query, category, installable }) {
  if (category && plugin.category !== category) return false;
  if (installable && !plugin.released) return false;
  const available = words(plugin.search);
  return words(query).every((word) => available.some((candidate) => candidate.startsWith(word)));
}

export function readFilters(search, categories) {
  const parameters = new URLSearchParams(search);
  const category = parameters.get("category") ?? "";
  return {
    query: parameters.get("q") ?? "",
    category: categories.includes(category) ? category : "",
    installable: parameters.get("installable") === "1",
  };
}

export function writeFilters({ query, category, installable }) {
  const parameters = new URLSearchParams();
  if (query.trim()) parameters.set("q", query.trim());
  if (category) parameters.set("category", category);
  if (installable) parameters.set("installable", "1");
  const search = parameters.toString();
  return search ? `?${search}` : "";
}

export function describeResults(count, total) {
  if (count === total) return `${total} plugins`;
  if (count === 0) return "No plugins match";
  return `${count} of ${total} plugins`;
}
