import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  countPlugins,
  fillMarkers,
  groupWebsitePlugins,
  renderCategoryFilter,
  renderPluginLedger,
  requirePluginAnchors,
} from "../scripts/website-plugins.mjs";

const icon = '<svg viewBox="0 0 24 24"><path d="M4 12h16" /></svg>';

describe("website plugin ledger", () => {
  it("groups plugins by app category order and name", () => {
    const groups = groupWebsitePlugins([
      entry("denote.notes", "Notes", "knowledge-management"),
      entry("denote.reference", "Reference", "other"),
      entry("denote.zeta", "Zeta tool", "code"),
      entry("denote.alpha", "Alpha tool", "code"),
    ]);

    assert.deepEqual(
      groups.map((group) => [group.label, group.plugins.map((plugin) => plugin.id)]),
      [
        ["Code", ["denote.alpha", "denote.zeta"]],
        ["Knowledge management", ["denote.notes"]],
        ["Other", ["denote.reference"]],
      ],
    );
  });

  it("lists plugins without a release last, as work in progress, until the catalog lists them", () => {
    const inProgress = [
      { id: "denote.alpha", name: "Old alpha", category: "code", description: "Synthetic." },
      { id: "denote.draft", name: "A draft", category: "code", description: "Synthetic." },
    ];
    const groups = groupWebsitePlugins([entry("denote.alpha", "Alpha", "code")], { inProgress });

    assert.deepEqual(countPlugins(groups), { total: 2, released: 1, inProgress: 1 });
    const html = renderPluginLedger(
      groups,
      new Map([["denote.alpha", icon], ["denote.draft", icon]]),
    );
    const [alpha, draft] = html.split("</article>");
    assert.match(alpha, /id="alpha"[^>]*data-released="true"/);
    assert.match(alpha, />v1\.2\.3</);
    assert.doesNotMatch(alpha, /Work in progress/);
    assert.match(draft, /id="draft"[^>]*data-released="false"/);
    assert.match(draft, />Work in progress</);
    assert.ok(
      draft.includes('href="https://github.com/denote-io/denote-draft/blob/main/docs/plan.md"'),
    );
  });

  it("rejects a plugin listed twice as in progress", () => {
    const draft = { id: "denote.draft", name: "Draft", category: "code", description: "Synthetic." };
    assert.throws(() => groupWebsitePlugins([], { inProgress: [draft, draft] }), /more than once/);
  });

  it("offers every category with its number of plugins", () => {
    const html = renderCategoryFilter(
      groupWebsitePlugins([
        entry("denote.alpha", "Alpha", "code"),
        entry("denote.beta", "Beta", "code"),
        entry("denote.notes", "Notes", "knowledge-management"),
      ]),
    );
    assert.match(html, /value="" checked \/><span>All plugins<\/span><span[^>]*>3</);
    assert.match(html, /value="code" \/><span>Code<\/span><span[^>]*>2</);
    assert.doesNotMatch(html, /value="security-privacy"/);
  });

  it("rejects home page links to plugins the directory does not list", () => {
    const groups = groupWebsitePlugins([entry("denote.alpha", "Alpha", "code")]);
    requirePluginAnchors('<a href="./plugins#alpha">Alpha</a><a href="./plugins">All</a>', groups);
    assert.throws(() => requirePluginAnchors('<a href="./plugins#gone">', groups), /unknown plugin gone/);
  });

  it("rejects catalog entries the site cannot represent", () => {
    assert.throws(
      () => groupWebsitePlugins([entry("denote.alpha", "Alpha", "unknown")]),
      /unknown category/,
    );
    assert.throws(
      () => groupWebsitePlugins([entry("example.alpha", "Alpha", "code")]),
      /example\.alpha is not a trusted denote\.<name> plugin ID/,
    );
    assert.throws(
      () =>
        groupWebsitePlugins([
          entry("denote.alpha", "Alpha", "code"),
          entry("denote.alpha", "Alpha", "code"),
        ]),
      /more than once/,
    );
    assert.throws(
      () =>
        groupWebsitePlugins([
          entry("denote.alpha", "Alpha", "code", { documentation: "../guide.md" }),
        ]),
      /unsafe denote\.alpha guide path/,
    );
    assert.throws(
      () =>
        groupWebsitePlugins([entry("denote.alpha", "Alpha", "code", { version: "main/../x" })]),
      /denote\.alpha has an invalid version: main\/\.\.\/x/,
    );
  });

  it("escapes catalog text, inlines the icon, and links each plugin to its repository and released guide", () => {
    const html = renderPluginLedger(
      groupWebsitePlugins([
        entry("denote.alpha-tool", 'Alpha <b>"tool"</b>', "code", {
          description: "Use & <script>",
          documentation: "docs/guide.md",
        }),
      ]),
      new Map([["denote.alpha-tool", `<!-- synthetic -->\n${icon}\n`]]),
    );

    assert.match(html, /<h2 id="category-code">Code<\/h2>/);
    assert.match(html, /Alpha &lt;b&gt;&quot;tool&quot;&lt;\/b&gt;/);
    assert.match(html, /<p>Use &amp; &lt;script&gt;<\/p>/);
    assert.ok(
      html.includes(`<span class="plugin-row__icon" aria-hidden="true"><!-- synthetic -->\n${icon}</span>`),
    );
    assert.ok(
      html.includes(
        '<h3><a href="https://github.com/denote-io/denote-alpha-tool/blob/v1.2.3/docs/guide.md">',
      ),
    );
    assert.ok(
      html.includes(
        '<a class="plugin-row__repository" href="https://github.com/denote-io/denote-alpha-tool">denote-io/denote-alpha-tool</a>',
      ),
    );
    assert.match(html, /v1\.2\.3/);
    assert.doesNotMatch(html, /<script>|<b>/);
  });

  it("requires a static SVG icon for every listed plugin", () => {
    const groups = groupWebsitePlugins([entry("denote.alpha", "Alpha", "code")]);

    assert.throws(
      () => renderPluginLedger(groups, new Map()),
      /denote\.alpha has no website icon at website\/assets\/plugins\/denote\.alpha\.svg/,
    );
    for (const unsafe of [
      '<svg onload="alert(1)"></svg>',
      "<svg><script>alert(1)</script></svg>",
      '<svg><use href="#shape" /></svg>',
      "<div></div>",
    ]) {
      assert.throws(
        () => renderPluginLedger(groups, new Map([["denote.alpha", unsafe]])),
        /denote\.alpha has an unsafe website icon/,
      );
    }
  });

  it("requires exactly one of each marker in the page", () => {
    assert.equal(
      fillMarkers("<p><!-- one -->/<!-- two --></p>", { one: 1, two: "2" }),
      "<p>1/2</p>",
    );
    assert.throws(() => fillMarkers("<p></p>", { one: 1 }), /found 0/);
    assert.throws(() => fillMarkers("<!-- one --><!-- one -->", { one: 1 }), /found 2/);
  });
});

function entry(id, name, category, overrides = {}) {
  return {
    manifest: {
      id,
      name,
      category,
      version: "1.2.3",
      description: "Synthetic plugin description.",
      documentation: "guide.md",
      ...overrides,
    },
  };
}
