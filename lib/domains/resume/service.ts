import { collection, collectionNames } from "@/lib/db"

import type { Resume, ResumeInput } from "./types"

const docs = collection<Resume>(collectionNames.resume)
const KEY = "main"

export async function getResume(): Promise<Resume | null> {
  return docs.get(KEY)
}

export async function upsertResume(input: ResumeInput): Promise<Resume> {
  return docs.put(KEY, { ...input, key: KEY, updatedAt: new Date() })
}
