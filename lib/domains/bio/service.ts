import { collection, collectionNames } from "@/lib/db"

import type { Bio, BioInput } from "./types"

const docs = collection<Bio>(collectionNames.bio)
const KEY = "main"

export async function getBio(): Promise<Bio | null> {
  return docs.get(KEY)
}

export async function upsertBio(input: BioInput): Promise<Bio> {
  return docs.put(KEY, { ...input, key: KEY, updatedAt: new Date() })
}
