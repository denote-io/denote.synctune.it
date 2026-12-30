import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeResults, matchesPlugin, readFilters, writeFilters } from "./plugin-filter.js";

const plugin = { category: "code", released: false, search: "Alpha tool denote.alpha Résumé checker Code" };
const all = { query: "", category: "", installable: false };

describe("plugin filter", () => {
  it("matches every word in any order, ignoring case, accents, and extra spaces", () => {
    for (const query of ["", "  ", "ALPHA", "resume  alpha", "chécker", "alp", "denote.alpha"]) {
      assert.equal(matchesPlugin(plugin, { ...all, query }), true, query);
    }
    assert.equal(matchesPlugin(plugin, { ...all, query: "alpha missing" }), false);
    assert.equal(matchesPlugin(plugin, { ...all, query: "ool" }), false, "inside a word");
  });

  it("combines the search with category and availability", () => {
    assert.equal(matchesPlugin(plugin, { ...all, category: "code" }), true);
    assert.equal(matchesPlugin(plugin, { ...all, category: "other" }), false);
    assert.equal(matchesPlugin(plugin, { ...all, installable: true }), false);
    assert.equal(matchesPlugin({ ...plugin, released: true }, { ...all, installable: true }), true);
  });

  it("round-trips filters through the address and drops unknown categories", () => {
    const filters = { query: "a & b", category: "code", installable: true };
    assert.deepEqual(readFilters(writeFilters(filters), ["", "code"]), filters);
    assert.equal(writeFilters({ ...all, query: "  " }), "");
    assert.deepEqual(readFilters("?category=gone", ["", "code"]), all);
  });

  it("describes the results", () => {
    assert.equal(describeResults(4, 4), "4 plugins");
    assert.equal(describeResults(1, 4), "1 of 4 plugins");
    assert.equal(describeResults(0, 4), "No plugins match");
  });
});
