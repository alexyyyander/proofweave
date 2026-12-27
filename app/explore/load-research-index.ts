import type { CatalogReader } from "@/db/repositories/catalog";
import type { CatalogQuery } from "@/packages/domain/catalog-browser";

// Bound the wait for each part of the streamed page. A metadata outage must
// not discard usable search results. Some adapters throw before returning a Promise.
async function readPart<T>(part: "results" | "metadata", read: () => Promise<T>, timeoutMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      read(),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          console.warn("Explore read timed out", part);
          resolve(null);
        }, timeoutMs);
      }),
    ]);
  } catch {
    // Never log raw query text, user input or connection details.
    console.warn("Explore read failed", part);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadResearchIndex(
  repository: Pick<CatalogReader, "browse" | "metadata">,
  query: CatalogQuery,
  limits = { results: 8000, metadata: 3000 },
) {
  const [page, metadata] = await Promise.all([
    readPart("results", () => repository.browse({ ...query, kind: "frontier" }), limits.results),
    readPart("metadata", () => repository.metadata("frontier"), limits.metadata),
  ]);
  return { page, metadata };
}
