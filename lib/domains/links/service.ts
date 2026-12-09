import { collection, collectionNames } from "@/lib/db"

import type { Links, LinksInput } from "./types"

const docs = collection<Links>(collectionNames.links)
const KEY = "main"

export async function getLinks(): Promise<Links | null> {
  return docs.get(KEY)
}

export async function upsertLinks(input: LinksInput): Promise<Links> {
  return docs.put(KEY, { ...input, key: KEY, updatedAt: new Date() })
}
