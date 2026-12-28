import type { CatalogReader } from "@/db/repositories/catalog";
import type { CatalogQuery } from "@/packages/domain/catalog-browser";
import { InvalidCatalogCursor } from "@/services/catalog/browser";
import { browseSnapshot, snapshotProblem } from "@/services/catalog/public-snapshot";

// Bound streamed reads, including synchronous binding failures. A null lookup
// is authoritative. Only failed or timed-out reads return undefined.
async function readPart<T>(part: string, read: () => Promise<T>, timeoutMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      read(),
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => {
          console.warn("Explore read timed out", part);
          resolve(undefined);
        }, timeoutMs);
      }),
    ]);
  } catch (error) {
    if (error instanceof InvalidCatalogCursor) throw error;
    console.warn("Explore read failed", part);
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadResearchPage(
  repository: Pick<CatalogReader, "browse">, query: CatalogQuery, cursor?: string | null, timeoutMs = 2000,
) {
  const options = { ...query, kind: "frontier" as const, ...(cursor ? { cursor } : {}) };
  return await readPart("results", () => repository.browse(options), timeoutMs) ?? browseSnapshot(options);
}

export async function loadResearchIndex(
  repository: Pick<CatalogReader, "browse" | "metadata">,
  query: CatalogQuery,
  limits = { results: 2000, metadata: 1600 },
) {
  const [page, metadata] = await Promise.all([
    loadResearchPage(repository, query, null, limits.results),
    readPart("metadata", () => repository.metadata("frontier"), limits.metadata),
  ]);
  return { page, metadata: page.snapshot ?? metadata ?? null };
}

export async function loadResearchProblem(repository: Pick<CatalogReader, "findBySlug">, slug: string) {
  const live = await readPart("problem", () => repository.findBySlug(slug), 2000);
  if (live !== undefined) return { project: live, snapshot: false };
  return { project: snapshotProblem(slug), snapshot: true };
}
