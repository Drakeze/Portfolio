import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

// Usage: bun run seed:content            -> local D1
//        SEED_REMOTE=1 bun run seed:content -> production D1
// Ids are derived from (collection, key), so reseeding updates in place.
const rows: string[] = []
const q = (s: string) => `'${s.replace(/'/g, "''")}'`

export function upsert(collection: string, key: string, doc: Record<string, unknown>) {
  const id = createHash("sha1").update(`${collection}:${key}`).digest("hex").slice(0, 24)
  const json = JSON.stringify(doc) // Dates -> ISO strings; undefined dropped
  rows.push(
    `INSERT INTO docs (collection, id, data) VALUES (${q(collection)}, ${q(id)}, ${q(json)}) ` +
      `ON CONFLICT(collection, id) DO UPDATE SET data = json_patch(docs.data, excluded.data);`,
  )
}

export function flush() {
  const file = join(mkdtempSync(join(tmpdir(), "seed-")), "seed.sql")
  writeFileSync(file, rows.join("\n"))
  execFileSync("bunx", ["wrangler", "d1", "execute", "DB", process.env.SEED_REMOTE ? "--remote" : "--local", "--file", file], {
    stdio: "inherit",
  })
  console.log(`Seeded ${rows.length} documents (${process.env.SEED_REMOTE ? "remote" : "local"}).`)
}
