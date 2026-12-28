import seed from "../../data/explore-snapshot.json" with { type: "json" };
import type { CatalogProblem, CatalogProblemSummary } from "../../packages/domain/catalog";
import type { CatalogBrowseOptions, CatalogPage } from "../../packages/domain/catalog-browser";
import { catalogPageWindow, readCursor } from "./browser.ts";

// Public, release-pinned records only. Never use this reader to authorize a
// submission or to infer the state of a live proof, account or research graph.
const entries = seed.entries.map(({ record, ...row }) => {
  const problem = record as CatalogProblem;
  const { title, projectTitle, informalStatement, subjects, declaration, source } = problem;
  const tokens = words([title, projectTitle, informalStatement, declaration.qualifiedName,
    source.upstreamName, ...subjects.flatMap(item => [item.name, item.amsCode])].join(" "));
  return { ...row, title, problem, tokens };
});

function words(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function summary(problem: CatalogProblem): CatalogProblemSummary {
  const { id, slug, title, projectTitle, domain, researchStatus, informalStatement, proofState,
    displayStatuses, subjects, collections, declaration, source } = problem;
  return {
    id, slug, title, projectTitle, domain, researchStatus, informalStatement, proofState, displayStatuses,
    subjects: subjects.map(({ id, slug, name, amsCode }) => ({ id, slug, name, amsCode })),
    collections: collections.map(({ tier, role, position }) => ({ tier, role, position })),
    declaration: { qualifiedName: declaration.qualifiedName },
    source: { upstreamName: source.upstreamName, revisionTag: source.revisionTag },
  };
}

type Key = { priority: number; title: string; id: string; subject_code: string };
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export function browseSnapshot(options: CatalogBrowseOptions): CatalogPage {
  if (options.kind !== "frontier") throw new Error("Only the public frontier is bundled");
  const cursor = readCursor(options);
  const terms = words(options.q);
  function order(a: Key, b: Key) {
    const primary = options.sort === "recommended" ? b.priority - a.priority
      : options.sort === "subject" ? compare(a.subject_code, b.subject_code) : 0;
    return primary || compare(a.title, b.title) || compare(a.id, b.id);
  }
  const filtered = entries.filter(row =>
    (options.opportunity === "all" || options.opportunity === row.opportunity) &&
    (options.scope === "all" || options.scope === row.scope) &&
    (options.subject === "all" || row.problem.subjects.some(s => s.slug === options.subject)) &&
    (!options.q || (terms.length > 0 && terms.every(term => row.tokens.some(word => word.startsWith(term))))) &&
    (!cursor || order(row, { ...cursor, subject_code: cursor.subject }) > 0)
  ).sort(order);
  const { ids, nextCursor } = catalogPageWindow(options, filtered);
  return { records: filtered.slice(0, ids.length).map(row => summary(row.problem)), nextCursor, snapshot: seed.metadata };
}

export function snapshotProblem(slug: string) {
  return entries.find(row => row.problem.slug === slug)?.problem;
}
