// Mirrors pluginRepository() in plugin-downloads.mjs, which needs installed
// dependencies that the Pages workflow does not install.
const PLUGIN_ORGANIZATION = "denote-io";
const TRUSTED_PLUGIN_ID = /^denote\.([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const SEMANTIC_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
// The Reference plugin is an SDK lifecycle fixture, not a user workflow.
const DEVELOPER_PLUGIN_IDS = new Set(["denote.reference"]);
// Order and labels match Settings → Plugins.
const CATEGORY_LABELS = new Map([
  ["code", "Code"],
  ["productivity", "Productivity"],
  ["knowledge-management", "Knowledge management"],
  ["editor-writing", "Editor and writing"],
  ["diagrams-visualization", "Diagrams and visualization"],
  ["collaboration", "Collaboration"],
  ["accessibility", "Accessibility"],
  ["security-privacy", "Security and privacy"],
  ["other", "Other"],
]);

/**
 * Groups released catalog plugins together with plugins that have a repository
 * but no release yet. A plugin in both lists is released: the catalog wins.
 */
export function groupWebsitePlugins(catalog, { inProgress = [], searchTerms = {} } = {}) {
  if (!Array.isArray(catalog) || !Array.isArray(inProgress)) {
    throw new TypeError("The plugin catalog and the in-progress list must be arrays.");
  }
  const groups = new Map(
    [...CATEGORY_LABELS].map(([id, label]) => [id, { id, label, plugins: [] }]),
  );
  const add = (source, released) => {
    const id = requireText(source?.id, "plugin id");
    if (seen.has(id)) throw new Error(`The plugin catalog lists ${id} more than once.`);
    seen.add(id);
    const group = groups.get(source.category);
    if (!group) {
      throw new Error(`Plugin ${id} uses unknown category ${String(source.category)}.`);
    }
    const repository = pluginRepository(id);
    const version = released ? requireVersion(source.version, id) : null;
    const reference = released ? `v${version}` : "main";
    const page = released ? requirePackagePath(source.documentation, `${id} guide`) : "docs/plan.md";
    group.plugins.push({
      id,
      name: requireText(source.name, `${id} name`),
      description: requireText(source.description, `${id} description`),
      version,
      developer: DEVELOPER_PLUGIN_IDS.has(id),
      searchTerms: searchTerms[id] ?? "",
      repository,
      repositoryUrl: `https://github.com/${repository}`,
      guideUrl: `https://github.com/${repository}/blob/${encodeURIComponent(reference)}/${encodePath(page)}`,
    });
  };
  const seen = new Set();
  for (const entry of catalog) add(entry?.manifest, true);
  const released = new Set(seen);
  for (const plugin of inProgress) {
    if (!released.has(plugin?.id)) add(plugin, false);
  }
  return [...groups.values()]
    .filter((group) => group.plugins.length > 0)
    .map((group) => ({
      ...group,
      plugins: group.plugins.sort((left, right) =>
        Number(right.version !== null) - Number(left.version !== null) ||
        left.name.localeCompare(right.name, "en"),
      ),
    }));
}

export function pluginIconPath(plugin) {
  return `assets/plugins/${plugin.id}.svg`;
}

/** The fragment that addresses a plugin on the plugins page, such as `git`. */
export function pluginAnchor(plugin) {
  return plugin.id.replace(/^denote\./, "");
}

export function countPlugins(groups) {
  const plugins = groups.flatMap((group) => group.plugins);
  const released = plugins.filter((plugin) => plugin.version !== null).length;
  return { total: plugins.length, released, inProgress: plugins.length - released };
}

export function renderPluginLedger(groups, icons) {
  return groups
    .map((group) => {
      const headingId = escapeHtml(`category-${group.id}`);
      const rows = group.plugins
        .map((plugin) => renderPlugin(plugin, group, requireSafeIcon(icons.get(plugin.id), plugin.id)))
        .join("\n");
      return [
        `<section class="plugin-group" data-plugin-group aria-labelledby="${headingId}">`,
        `<h2 id="${headingId}">${escapeHtml(group.label)}</h2>`,
        rows,
        "</section>",
      ].join("\n");
    })
    .join("\n");
}

export function renderCategoryFilter(groups) {
  const option = (value, label, count) =>
    `<label><input type="radio" name="category" value="${escapeHtml(value)}"${value ? "" : " checked"} /><span>${escapeHtml(label)}</span><span class="directory__count" aria-hidden="true">${count}</span></label>`;
  return [
    option("", "All plugins", countPlugins(groups).total),
    ...groups.map((group) => option(group.id, group.label, group.plugins.length)),
  ].join("\n");
}

/** Replaces each `<!-- name -->` marker, which the page must contain exactly once. */
export function fillMarkers(html, markers) {
  return Object.entries(markers).reduce((page, [name, content]) => {
    const parts = page.split(`<!-- ${name} -->`);
    if (parts.length !== 2) {
      throw new Error(
        `The page must contain exactly one <!-- ${name} --> marker; found ${parts.length - 1}.`,
      );
    }
    return parts.join(String(content));
  }, html);
}

/** Fails when a page links to a plugin the plugins page does not list. */
export function requirePluginAnchors(html, groups) {
  const anchors = new Set(groups.flatMap((group) => group.plugins.map(pluginAnchor)));
  for (const [, anchor] of html.matchAll(/href="\.\/plugins#([^"]*)"/g)) {
    if (!anchors.has(anchor)) throw new Error(`The home page links to unknown plugin ${anchor}.`);
  }
}

function renderPlugin(plugin, group, icon) {
  const released = plugin.version !== null;
  const search = [plugin.name, plugin.id, plugin.description, group.label, plugin.searchTerms,
    released ? "" : "work in progress wip"].join(" ");
  return [
    `<article class="plugin-row" id="${escapeHtml(pluginAnchor(plugin))}" data-plugin data-category="${escapeHtml(group.id)}" data-released="${released}" data-search="${escapeHtml(search)}">`,
    `<span class="plugin-row__icon" aria-hidden="true">${icon}</span>`,
    "<div>",
    `<h3><a href="${escapeHtml(plugin.guideUrl)}">${escapeHtml(plugin.name)}</a>${plugin.developer ? ' <span class="plugin-row__tag">For plugin developers</span>' : ""}</h3>`,
    `<p>${escapeHtml(plugin.description)}</p>`,
    `<a class="plugin-row__repository" href="${escapeHtml(plugin.repositoryUrl)}">${escapeHtml(plugin.repository)}</a>`,
    "</div>",
    released
      ? `<span class="plugin-row__status">v${escapeHtml(plugin.version)}</span>`
      : '<span class="plugin-row__status plugin-row__status--wip">Work in progress</span>',
    "</article>",
  ].join("\n");
}

// Icons are inlined so they follow the theme color; allow only static SVG shapes.
function requireSafeIcon(markup, id) {
  if (typeof markup !== "string") {
    throw new Error(`Plugin ${id} has no website icon at website/${pluginIconPath({ id })}.`);
  }
  const icon = markup.trim();
  if (
    !/^(?:<!--[^]*?-->\s*)?<svg\b[^]*<\/svg>$/.test(icon) ||
    /<(?:script|style|foreignObject|image|use|a)\b|\son[a-z]+\s*=|href\s*=|url\(/i.test(icon)
  ) {
    throw new Error(`Plugin ${id} has an unsafe website icon.`);
  }
  return icon;
}

function requireText(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`The plugin catalog has a missing ${label}.`);
  }
  return value.trim();
}

function pluginRepository(id) {
  const name = TRUSTED_PLUGIN_ID.exec(id)?.[1];
  if (!name) throw new Error(`Plugin ${id} is not a trusted denote.<name> plugin ID.`);
  return `${PLUGIN_ORGANIZATION}/denote-${name}`;
}

function requireVersion(value, id) {
  const version = requireText(value, `${id} version`);
  if (!SEMANTIC_VERSION.test(version)) {
    throw new Error(`Plugin ${id} has an invalid version: ${version}.`);
  }
  return version;
}

function requirePackagePath(value, label) {
  const path = requireText(value, label);
  const segments = path.split("/");
  if (path.startsWith("/") || segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    throw new Error(`The plugin catalog has an unsafe ${label} path: ${path}.`);
  }
  return path;
}

function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
