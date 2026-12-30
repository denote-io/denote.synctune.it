# denote.synctune.it

The public website for [Denote](https://github.com/denote-io/denote), served at
[denote.synctune.it](https://denote.synctune.it). Part of Synctune. It is a
dependency-free static site: no framework, no bundler, and no npm dependencies.

## Develop

Use the Node.js version in `.node-version`.

```bash
npm test               # release, download, theme, plugin list, and search logic
npm run fetch:denote   # Denote's plugin catalog and release contract
npm run build          # writes dist/website
python3 -m http.server 4173 --directory dist/website
```

Tests use Node's built-in test runner and synthetic fixtures. For watch mode,
run `node --test --watch website/*.node.mjs`.

## Inputs from Denote

The site reads two files from the Denote repository's `main` branch, and its
latest release:

- `plugins/catalog.json` renders the plugins page and the plugin counts at build
  time.
- `release-assets.json` is the download contract. It is copied into the site,
  and `site.js` combines it with the latest GitHub release to resolve platform
  downloads in the browser.
- The latest release is saved as `latest-release.json`. GitHub's API allows few
  requests per IP address, so `site.js` uses this copy when a visitor's request
  is refused. Set `GITHUB_TOKEN` for `npm run fetch:denote` if your own address
  is over the limit.

`npm run fetch:denote` clones them into ignored `.denote/` with Git, which
follows GitHub's repository-transfer redirects. It tries `denote-io/denote`
first and then `mbianchidev/denote`; set `DENOTE_REPOSITORY` (comma-separated)
or `DENOTE_REF` to override. `npm run build` reads them from `DENOTE_SOURCE`
(default `.denote`).

The Pages workflow also runs daily, so catalog changes in Denote appear without
a commit here. Run the **Pages** workflow manually to publish one immediately.

## Plugin list

`website/plugins.html`, served at
[denote.synctune.it/plugins](https://denote.synctune.it/plugins), lists every
plugin, grouped by Denote's Settings → Plugins categories. The home page shows
only a few uses and a search field that opens this page. `npm run build` fills
both pages from two sources:

- Denote's catalog, for released plugins. Each links to its guide at the
  released tag in its plugin repository. The SDK-only Reference plugin is
  labeled **For plugin developers**.
- `inProgress` in `scripts/plugin-directory.json`, for plugins with a repository
  but no release. They show **Work in progress**, link to `docs/plan.md` on
  `main`, and come last in their category. When the catalog lists a plugin, its
  catalog entry replaces this one, so you can delete it at any time.

`searchTerms` in the same file adds words people may search for that are not in
a plugin's name or description, such as `docker` for Containers.

`plugins.js` filters the rendered list by search words, category, and whether a
plugin can be installed, and keeps the filters in the address, such as
`/plugins?q=todo&installable=1`. Without JavaScript the page shows the whole
list. Each plugin has an anchor, such as `/plugins#git`.

The build fails on an unknown category, an untrusted plugin ID, a home page link
to a plugin that is not listed, or a missing or non-static
`website/assets/plugins/<id>.svg` icon. Preview the built `dist/website`, not
the raw `website/` files. The deployed site serves pages without `.html`; with
the local server above, open `/plugins.html`.

A new plugin needs that icon: copy the matching unmodified icon from the
`lucide-static` release that matches Denote's locked `lucide-react` version,
keeping its license comment, and reuse the plugin's activity-rail icon when it
has one. `LICENSE-lucide.txt` in that folder carries the required notice.

## Privacy page

`website/privacy.html`, served at
[denote.synctune.it/privacy](https://denote.synctune.it/privacy), is the privacy
policy of the [Denote Web](https://github.com/denote-io/denote-web) extension,
linked from its Chrome Web Store listing. Keep its URL stable and its text the
same as `docs/privacy.md` in that repository.

## Design

The site extends Denote's Quiet Workbench rather than introducing a separate
marketing system. A file-path spine leads into the real application preview;
graphite/paper surfaces, moss actions, one-pixel rules, tight corners, and the
asymmetric mark carry the desktop identity. Platform downloads remain visible
together, with recommendation treated as supplementary text rather than hiding
alternatives. The plugins page is a ledger for scanning: icon, name linking to
the guide, description, a small monospace link to the repository, and the
version or a dashed amber **Work in progress** label.
Icons are website-owned Lucide outlines in the moss accent, reusing the
activity-rail icon where the app has one, because package icons are not a
consistent visual set. Follow Denote's
[design guide](https://github.com/denote-io/denote/blob/main/docs/design.md)
for shared interface conventions.

`denote-workspace.webp` shows a released Denote with an invented vault. Replace it
when the interface changes noticeably, and never use a real vault.

## Brand assets

The header and footer symbols, favicons, touch icon and social card come
unmodified from the Denote kit in
[synctune-io/branding](https://github.com/synctune-io/branding)
(`brands/denote-io/`). `symbol-on-dark.svg` (sage) and `symbol-on-light.svg`
(ink) switch with the site theme; keep them at 32px or larger, as the kit
requires for the folded-page D.

## Deploy

GitHub Pages uses **GitHub Actions** as its source, with the custom domain
`denote.synctune.it`. The Pages workflow tests and builds pull requests, and
deploys from `main`, the daily schedule, or manual dispatch.

## History

The site was developed in `website/` of the Denote repository; that history is
preserved here.

## License

[MIT](LICENSE)
