import type { D1Database } from "@cloudflare/workers-types"
import { getCloudflareContext } from "@opennextjs/cloudflare"

/**
 * Tiny document store over one D1 table (see migrations/0001_init.sql).
 * ponytail: every read loads a whole collection and filters/sorts in JS. Fine
 * for portfolio-sized data (tens of rows); move hot collections to real
 * columns if one ever grows past a few thousand.
 */
export const collectionNames = {
  bio: "bio",
  certifications: "certifications",
  companies: "companies",
  links: "links",
  messages: "messages",
  projects: "projects",
  resume: "resume",
  skills: "skills",
} as const

export async function getD1(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true })
  return env.DB
}

/** 24 hex chars, time-ordered (4-byte unix seconds + 8 random bytes), so id order is creation order. */
export function newId(): string {
  const time = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0")
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("")
  return time + rand
}

/** Malformed ids return false so callers 404 instead of throwing. */
export const isId = (id: string) => /^[0-9a-f]{24}$/.test(id)

const DATE_KEYS = new Set(["createdAt", "updatedAt", "dateIssued"])
const revive = (key: string, value: unknown) =>
  DATE_KEYS.has(key) && typeof value === "string" ? new Date(value) : value

type Row = { id: string; data: string }
export type WithId<T> = T & { _id: string }

function parse<T>(row: Row): WithId<T> {
  return { ...(JSON.parse(row.data, revive) as T), _id: row.id }
}

/** `undefined` values are dropped by JSON.stringify, so `patch` can clear a field by passing undefined. */
function serialise(doc: object) {
  const { _id: _ignored, ...rest } = doc as { _id?: string }
  return JSON.stringify(rest)
}

export function collection<T extends object>(name: string) {
  return {
    async all(): Promise<WithId<T>[]> {
      const db = await getD1()
      const { results } = await db
        .prepare("SELECT id, data FROM docs WHERE collection = ? ORDER BY id")
        .bind(name)
        .all<Row>()
      return results.map((row) => parse<T>(row))
    },

    async get(id: string): Promise<WithId<T> | null> {
      const db = await getD1()
      const row = await db
        .prepare("SELECT id, data FROM docs WHERE collection = ? AND id = ?")
        .bind(name, id)
        .first<Row>()
      return row ? parse<T>(row) : null
    },

    async insert(doc: T): Promise<WithId<T>> {
      const db = await getD1()
      const id = newId()
      await db
        .prepare("INSERT INTO docs (collection, id, data) VALUES (?, ?, ?)")
        .bind(name, id, serialise(doc))
        .run()
      return { ...doc, _id: id }
    },

    /** Insert-or-replace at a fixed id (singletons like bio use id "main"). */
    async put(id: string, doc: T): Promise<WithId<T>> {
      const db = await getD1()
      await db
        .prepare(
          "INSERT INTO docs (collection, id, data) VALUES (?, ?, ?) ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data",
        )
        .bind(name, id, serialise(doc))
        .run()
      return { ...doc, _id: id }
    },

    async patch(id: string, patch: Partial<T>): Promise<WithId<T> | null> {
      const current = await this.get(id)
      if (!current) return null
      const next = { ...current, ...patch } as WithId<T>
      const db = await getD1()
      await db
        .prepare("UPDATE docs SET data = ? WHERE collection = ? AND id = ?")
        .bind(serialise(next), name, id)
        .run()
      return JSON.parse(JSON.stringify(next), revive) as WithId<T>
    },

    async remove(id: string): Promise<WithId<T> | null> {
      const current = await this.get(id)
      if (!current) return null
      const db = await getD1()
      await db.prepare("DELETE FROM docs WHERE collection = ? AND id = ?").bind(name, id).run()
      return current
    },

    async count(): Promise<number> {
      const db = await getD1()
      const row = await db
        .prepare("SELECT COUNT(*) AS n FROM docs WHERE collection = ?")
        .bind(name)
        .first<{ n: number }>()
      return row?.n ?? 0
    },
  }
}

/** Mongo-style ascending compare: missing values sort first. */
export const cmp = (a: unknown, b: unknown) => {
  if (a == null && b == null) return 0
  if (a == null) return -1
  if (b == null) return 1
  return a < b ? -1 : a > b ? 1 : 0
}
