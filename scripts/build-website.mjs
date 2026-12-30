import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  countPlugins,
  fillMarkers,
  groupWebsitePlugins,
  pluginIconPath,
  renderCategoryFilter,
  renderPluginLedger,
  requirePluginAnchors,
} from "./website-plugins.mjs";

// The plugin catalog and release download contract come from a Denote checkout.
const denote = resolve(process.env.DENOTE_SOURCE ?? ".denote");
const destination = resolve("dist/website");
rmSync(destination, { recursive: true, force: true });
mkdirSync(destination, { recursive: true });
cpSync(resolve("website"), destination, { recursive: true });
for (const name of ["release-assets.json", "latest-release.json"]) {
  cpSync(resolve(denote, name), resolve(destination, name));
}

const groups = groupWebsitePlugins(
  readJson(resolve(denote, "plugins/catalog.json")),
  readJson(resolve("scripts/plugin-directory.json")),
);
const icons = new Map();
for (const plugin of groups.flatMap((group) => group.plugins)) {
  const iconPath = resolve("website", pluginIconPath(plugin));
  if (existsSync(iconPath)) icons.set(plugin.id, readFileSync(iconPath, "utf8"));
}
const counts = countPlugins(groups);
fillPage("index.html", { "plugin-count": counts.total });
requirePluginAnchors(readFileSync(resolve(destination, "index.html"), "utf8"), groups);
fillPage("plugins.html", {
  "plugin-count": counts.total,
  "plugin-released-count": counts.released,
  "plugin-wip-count": counts.inProgress,
  "plugin-categories": renderCategoryFilter(groups),
  "plugin-catalog": renderPluginLedger(groups, icons),
});

console.log(
  `Built static website with ${counts.total} plugins (${counts.inProgress} in progress) at ${destination}`,
);

function fillPage(name, markers) {
  const path = resolve(destination, name);
  writeFileSync(path, fillMarkers(readFileSync(path, "utf8"), markers));
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`Unable to read ${path}: ${error.message}`, { cause: error });
  }
}
