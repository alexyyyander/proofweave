import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { loadResearchIndex } from "../../app/explore/load-research-index";
import { ExploreCatalog } from "../../app/explore/ExploreCatalog";
import { I18nProvider } from "../../app/i18n/client";
import { getDictionary } from "../../app/i18n/dictionaries";
import { parseCatalogQuery } from "../../packages/domain/catalog-browser";

const query = parseCatalogQuery(new URLSearchParams("q=Navier&sort=title&subject=analysis"));
const page = { records: [], nextCursor: null };
const metadata = { total: 20, bounded: 5, opportunities: { advance: 15, verified: 3, formalize: 2 }, subjects: [] };

test("a failed statistics query preserves results and the live search in each locale", async () => {
  const result = await loadResearchIndex({
    browse: async options => {
      assert.deepEqual(options, { ...query, kind: "frontier" });
      return page;
    },
    metadata: async () => { throw new Error("statistics unavailable"); },
  }, query);
  assert.equal(result.page, page);
  assert.equal(result.metadata, null);
  for (const locale of ["en", "zh-CN"] as const) {
    const dictionary = getDictionary(locale);
    const html = renderToStaticMarkup(
      <I18nProvider locale={locale} dictionary={dictionary}>
        <ExploreCatalog initialPage={page} metadata={result.metadata} initialQuery={query} />
      </I18nProvider>,
    );
    assert.ok(html.includes(dictionary["explore.error.metadata"]));
    assert.ok(html.includes('type="search"'));
    assert.ok(html.includes('value="analysis"'));
    assert.ok(html.includes('href="' + (locale === "en" ? "" : "/zh-CN") + '/explore?q=Navier&amp;subject=analysis&amp;sort=title"'));
    assert.doesNotMatch(html, /research-index-summary/);
  }
});

test("missing database bindings and failed result reads are distinct from a successful empty result", async () => {
  const failed = await loadResearchIndex({
    browse: async () => { throw new Error("browse failed"); },
    metadata: () => { throw new Error("synchronous binding failure"); },
  }, query);
  assert.deepEqual(failed, { page: null, metadata: null });
  const empty = await loadResearchIndex({ browse: async () => page, metadata: async () => metadata }, query);
  assert.deepEqual(empty, { page, metadata });
});

test("a stalled catalog read never blocks the other part indefinitely", async () => {
  const stalled = () => new Promise<never>(() => {});
  const limits = { results: 15, metadata: 15 };
  assert.deepEqual(await loadResearchIndex({ browse: async () => page, metadata: stalled }, query, limits),
    { page, metadata: null });
  assert.deepEqual(await loadResearchIndex({ browse: stalled, metadata: async () => metadata }, query, limits),
    { page: null, metadata });
});
