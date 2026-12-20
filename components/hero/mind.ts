// SPIKE: the content behind the neural hero. Each node is a field Anthony
// studies or runs; each edge is a real connection between two of them.
import type { DotVariant } from "@/components/dot"

export type MindId = "ai" | "network" | "civil" | "architecture" | "design" | "earth" | "stream"

export type MindNode = {
  id: MindId
  label: string
  /** Short label for the phone band, where seven full labels don't fit. */
  short: string
  /** Dot-system colour: purple = architecture discipline, amber = tools/engineering, teal = personal products. */
  dot: Exclude<DotVariant, "status" | "client">
  /** true = still learning it (drawn as an open ring); false = already running (filled). */
  studying: boolean
  /** Anchor inside the network area, 0-1 on each axis. */
  x: number
  y: number
}

export const MIND_NODES: MindNode[] = [
  { id: "ai", label: "AI Engineering", short: "AI", dot: "tool", studying: true, x: 0.14, y: 0.2 },
  { id: "network", label: "Network Engineering", short: "Network", dot: "tool", studying: true, x: 0.5, y: 0.1 },
  { id: "civil", label: "Civil Engineering", short: "Civil", dot: "architecture", studying: true, x: 0.18, y: 0.64 },
  { id: "architecture", label: "Architecture", short: "Arch", dot: "architecture", studying: true, x: 0.52, y: 0.52 },
  { id: "design", label: "Graphic Design", short: "Design", dot: "product", studying: true, x: 0.84, y: 0.4 },
  { id: "earth", label: "Earth Plus", short: "Earth+", dot: "product", studying: false, x: 0.78, y: 0.84 },
  { id: "stream", label: "Streaming & Gaming", short: "Stream", dot: "product", studying: false, x: 0.9, y: 0.12 },
]

export type MindEdge = { a: MindId; b: MindId; why: string }

// TODO(human): list how these fields have actually been connecting for you.
// Two starters show the shape; replace or extend them with your own.
export const MIND_EDGES: MindEdge[] = [
  { a: "architecture", b: "civil", why: "Form meets structure" },
  { a: "ai", b: "network", why: "Models need systems to run on" },
]
