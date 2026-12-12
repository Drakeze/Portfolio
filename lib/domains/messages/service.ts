import { collection, collectionNames, isId } from "@/lib/db"
import { cityFor } from "@/lib/globe/cities"
import type { Signature } from "@/lib/types/signature"

import { type Message, type MessageInput, type MessageUpdateInput } from "./types"

const messages = collection<Message>(collectionNames.messages)

const newestFirst = (a: Message, b: Message) => +b.createdAt - +a.createdAt

export async function listMessages() {
  return (await messages.all()).filter((m) => m.source === "contact").sort(newestFirst)
}

export async function listNameSubmissions() {
  return (await messages.all()).filter((m) => m.source === "globe").sort(newestFirst)
}

export async function countPendingNameSubmissions() {
  return (await messages.all()).filter((m) => m.source === "globe" && !m.read).length
}

export async function getMessageById(id: string) {
  return isId(id) ? messages.get(id) : null
}

export async function createMessage(input: MessageInput) {
  return messages.insert({ ...input, read: input.read ?? false, createdAt: new Date() })
}

export async function updateMessage(id: string, input: MessageUpdateInput) {
  return isId(id) ? messages.patch(id, input) : null
}

export async function deleteMessage(id: string) {
  return isId(id) ? messages.remove(id) : null
}

export async function countMessages() {
  return messages.count()
}

export async function countNewMessages() {
  return (await messages.all()).filter((m) => !m.read).length
}

/**
 * Approved globe signatures, in the shape the hero canvas wants.
 *
 * The only public, unauthenticated read of this collection, so both privacy
 * properties live here and nowhere else: approved rows only (read: true), and
 * only a first name ever leaves this function. Only the name is used.
 *
 * Dot positions are decorative - the globe form collects a name and nothing
 * else - so each row is assigned a recognisable city derived from its _id
 * rather than stored. Sorting by _id keeps that assignment stable as new
 * signatures are approved.
 */
export async function listGlobeSignatures(): Promise<Signature[]> {
  const rows = (await messages.all()).filter((m) => m.source === "globe" && m.read)

  const taken = new Set<number>()

  return rows.map((row, index) => {
    const city = cityFor(row._id, taken)
    return {
      // Not the ObjectId: it encodes a creation timestamp, and a React key is
      // all the client needs.
      id: `pin-${index}`,
      name: row.name.split(" ")[0] ?? "",
      location: city.name,
      lat: city.lat,
      lon: city.lon,
    }
  })
}
