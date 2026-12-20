// SPIKE: the content behind the neural hero. Each node is a field Anthony
// studies or runs; each edge is a real connection between two of them.
// The story: gaming is the root. Modding game files led to code, streaming to
// community, and building in Minecraft to architecture and civil. Anime and
// music led to design (Photoshop), then clothing and Earth Plus; AI and VR
// pull design forward.
import type { DotVariant } from "@/components/dot"

export type MindId = "dev" | "ai" | "network" | "civil" | "architecture" | "design" | "earth" | "stream"

export type MindNode = {
  id: MindId
  label: string
  /** Short label for the phone band, where full labels don't fit. */
  short: string
  /** Dot-system colour: purple = architecture discipline, amber = tools/engineering, teal = personal products. */
  dot: Exclude<DotVariant, "status" | "client">
  /** true = still learning it (drawn as an open ring); false = already running (filled). */
  studying: boolean
  /** Anchor inside the network area, 0-1 on each axis. */
  x: number
  y: number
  /** Set on a node that touches every other field (Earth Plus): drawn as faint mission links, shown on hover. */
  mission?: string
}

export const MIND_NODES: MindNode[] = [
  { id: "stream", label: "Gaming & Streaming", short: "Games", dot: "product", studying: false, x: 0.36, y: 0.64 },
  { id: "dev", label: "Development", short: "Code", dot: "tool", studying: false, x: 0.1, y: 0.42 },
  { id: "ai", label: "AI Engineering", short: "AI", dot: "tool", studying: true, x: 0.3, y: 0.1 },
  { id: "network", label: "Network Engineering", short: "Network", dot: "tool", studying: true, x: 0.46, y: 0.05 },
  { id: "architecture", label: "Architecture", short: "Arch", dot: "architecture", studying: true, x: 0.88, y: 0.22 },
  { id: "civil", label: "Civil Engineering", short: "Civil", dot: "architecture", studying: true, x: 0.9, y: 0.62 },
  { id: "design", label: "Graphic Design", short: "Design", dot: "product", studying: true, x: 0.74, y: 0.1 },
  {
    id: "earth",
    label: "Earth Plus",
    short: "Earth+",
    dot: "product",
    studying: false,
    x: 0.7,
    y: 0.9,
    mission: "Everything I build asks: who does this help?",
  },
]

/** The centre node: every field connects to it with a faint spoke. */
export const ME = { label: "Anthony", short: "Me", x: 0.54, y: 0.4, tagline: "All of it, one person building across it" }

export type MindEdge = { a: MindId; b: MindId; why: string }

export const MIND_EDGES: MindEdge[] = [
  { a: "stream", b: "dev", why: "Modding game files taught me code" },
  { a: "stream", b: "architecture", why: "Building houses in Minecraft" },
  { a: "stream", b: "civil", why: "Building streets and roads" },
  { a: "stream", b: "earth", why: "Streaming grew into community work" },
  { a: "dev", b: "ai", why: "Code leads into AI" },
  { a: "ai", b: "network", why: "Model hierarchies led to wiring systems" },
  { a: "design", b: "network", why: "Early breadboards and electrical work" },
  { a: "design", b: "earth", why: "Anime and music into clothing and art" },
  { a: "design", b: "ai", why: "AI pushes the art further" },
  // VR is the thread, not a node: test skyscrapers without building them.
  { a: "architecture", b: "dev", why: "VR: test skyscrapers before building" },
  { a: "architecture", b: "civil", why: "Form meets structure" },
]
