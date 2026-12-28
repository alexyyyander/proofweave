// Regenerate with node --import tsx scripts/ingest/export-explore-snapshot.mjs.
// Only committed public seeds may enter the fallback, never a remote database.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { createClient } from "@libsql/client";
import { LibsqlD1Database } from "../../services/database/libsql-d1-adapter.mjs";
import { loadProofweaveMigrations, applyProofweaveMigrations } from "../../services/database/libsql-migrations.mjs";
import { backfillCatalogBrowseBatch } from "../../services/catalog/backfill.ts";
import { verifyCatalogBrowse } from "../backfill-catalog-browse.mjs";

const database = new LibsqlD1Database(createClient({ url: ":memory:" }));
// Run the real public reader against a fresh in-memory Worker binding.
const binding = "data:text/javascript,export%20const%20env%3D%7B%7D";
const hooks = registerHooks({
  resolve(name, context, next) {
    return name === "cloudflare:workers" ? { url: binding, shortCircuit: true } : next(name, context);
  },
});
try {
  await applyProofweaveMigrations({ database, migrations: await loadProofweaveMigrations() });
  let after = "";
  do {
    after = (await backfillCatalogBrowseBatch(database, after)).nextId;
  } while (after);
  await verifyCatalogBrowse(database);
  const { env } = await import(binding);
  env.DB = database;
  const { getCatalogRepository } = await import("../../db/repositories/catalog.ts");
  const repo = getCatalogRepository();
  const metadata = await repo.metadata("frontier");
  const records = await repo.list("frontier");
  const rows = (await database.prepare(`SELECT id, priority, subject_code, opportunity, scope
    FROM catalog_browse WHERE kind = 'frontier' ORDER BY sort_priority, title, id`).all()).results;
  assert.ok(metadata.total > 0 && metadata.total === rows.length && records.length === rows.length);
  const output = rows.map(row => {
    const record = records.find(item => item.id === row.id);
    assert.equal(record?.kind, "frontier");
    return JSON.stringify({ ...row, record });
  });
  const json = `{\n  "metadata": ${JSON.stringify(metadata)},\n  "entries": [\n    ${output.join(",\n    ")}\n  ]\n}\n`;
  const target = new URL("../../data/explore-snapshot.json", import.meta.url);
  if (process.argv.includes("--check")) {
    assert.ok(await readFile(target, "utf8") === json, "Regenerate the Explore snapshot from the public migrations");
  } else {
    await writeFile(target, json);
  }
  console.log("Verified public Explore records:", rows.length);
} finally {
  hooks.deregister();
  database.close();
}
