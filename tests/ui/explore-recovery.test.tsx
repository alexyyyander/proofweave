import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { loadResearchIndex, loadResearchPage, loadResearchProblem } from "../../app/explore/load-research-index";
import { ExploreCatalog } from "../../app/explore/ExploreCatalog";
import { I18nProvider } from "../../app/i18n/client";
import { getDictionary } from "../../app/i18n/dictionaries";
import { InvalidCatalogCursor } from "../../services/catalog/browser";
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
  assert.ok(failed.page.snapshot);
  assert.equal(failed.page.snapshot, failed.metadata);
  assert.equal(failed.page.records.length, 0, "the subject filter still applies when offline");
  const empty = await loadResearchIndex({ browse: async () => page, metadata: async () => metadata }, query);
  assert.deepEqual(empty, { page, metadata });
});

test("a stalled catalog read never blocks the other part indefinitely", async () => {
  const stalled = () => new Promise<never>(() => {});
  const limits = { results: 15, metadata: 15 };
  assert.deepEqual(await loadResearchIndex({ browse: async () => page, metadata: stalled }, query, limits),
    { page, metadata: null });
  const failed = await loadResearchIndex({ browse: stalled, metadata: async () => metadata }, query, limits);
  assert.ok(failed.page.snapshot);
  assert.equal(failed.metadata, failed.page.snapshot);
  assert.notEqual(failed.metadata.total, metadata.total);
});

const offline = async () => { throw new Error("database offline"); };

test("the read-only edition exposes sources and localized retry links without live actions", async () => {
  const criteria = parseCatalogQuery(new URLSearchParams("q=Navier&sort=title"));
  const { page } = await loadResearchIndex({ browse: offline, metadata: offline }, criteria);
  assert.ok(page.snapshot);
  assert.ok(page.records.some(record => record.title.includes("Navier")));
  assert.ok(!JSON.stringify(page).includes("leanStatement"));
  for (const locale of ["en", "zh-CN"] as const) {
    const dictionary = getDictionary(locale);
    const html = renderToStaticMarkup(
      <I18nProvider locale={locale} dictionary={dictionary}>
        <ExploreCatalog initialPage={page} metadata={null} initialQuery={criteria} />
      </I18nProvider>,
    );
    assert.ok(html.includes(dictionary["explore.snapshot"]));
    assert.ok(html.includes('href="' + (locale === "en" ? "" : "/zh-CN") + '/explore?q=Navier&amp;sort=title"'));
    assert.match(html, /research-result-title/);
    assert.doesNotMatch(html, /workbench\?target=/);
  }
  const slug = page.records[0].slug;
  const fallback = await loadResearchProblem({ findBySlug: offline }, slug);
  assert.equal(fallback.snapshot, true);
  assert.ok(fallback.project?.declaration.sourceUrl.startsWith("https://"));
  assert.ok(fallback.project?.leanStatement);
  assert.deepEqual(await loadResearchProblem({ findBySlug: async () => null }, slug), { project: null, snapshot: false });
  assert.deepEqual(await loadResearchProblem({ findBySlug: offline }, "unknown"), { project: undefined, snapshot: true });
});

test("paging after an outage keeps query validation and rejects malformed cursors", async () => {
  const criteria = parseCatalogQuery(new URLSearchParams());
  const first = await loadResearchPage({ browse: offline }, criteria);
  assert.ok(first.nextCursor);
  const second = await loadResearchPage({ browse: offline }, criteria, first.nextCursor);
  assert.equal(new Set([...first.records, ...second.records].map(r => r.id)).size, 20);
  await assert.rejects(loadResearchPage({ browse: offline }, criteria, "bad"), InvalidCatalogCursor);
  await assert.rejects(loadResearchPage({ browse: offline }, query, first.nextCursor), InvalidCatalogCursor);
  await assert.rejects(loadResearchPage({ browse: async () => { throw new InvalidCatalogCursor(); } }, criteria), InvalidCatalogCursor);
});
