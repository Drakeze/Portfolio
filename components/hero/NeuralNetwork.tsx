"use client"

// SPIKE (throwaway): the "map of my mind" hero. Hubs are the fields in mind.ts
// (open ring = studying, filled = running). Story links come from MIND_EDGES;
// the faint ambient nodes are decoration. Pulses walk the story graph.
import { useEffect, useRef } from "react"

import { MOBILE_BREAKPOINT, MOBILE_GLOBE_H } from "./constants"
import { ME, MIND_EDGES, MIND_NODES } from "./mind"

const AMBIENT = 44
const LINK = 130 // px: max distance for an ambient link
const PULSE_SPEED = 240 // px/s
const TRAIL = 140 // px
const HUB_R = 7
const ME_R = 11
const ME_I = MIND_NODES.length // the centre node's index in `nodes`

const DOT_TOKEN = {
  tool: "--dot-tool",
  product: "--dot-product",
  architecture: "--dot-architecture",
} as const

type Node = { x: number; y: number; vx: number; vy: number; hub: number }
type Pulse = { path: number[]; d: number; color: string }

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

const idx = (id: string) => MIND_NODES.findIndex((n) => n.id === id)
const EDGES = MIND_EDGES.map((e) => ({ a: idx(e.a), b: idx(e.b), why: e.why }))
const STORY_ADJ: number[][] = MIND_NODES.map((_, i) =>
  EDGES.flatMap((e) => (e.a === i ? [e.b] : e.b === i ? [e.a] : [])),
)

// Fields that touch everything (Earth Plus): one faint link to every field the
// story graph doesn't already join them to. Kept out of STORY_ADJ so pulses
// don't shortcut through them.
const MISSION_LINKS = MIND_NODES.flatMap((m, a) =>
  m.mission
    ? MIND_NODES.flatMap((_, b) =>
        b === a || EDGES.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a)) ? [] : [{ a, b }],
      )
    : [],
)

function bfs(adj: number[][], from: number, to: number) {
  const prev = new Map<number, number>([[from, -1]])
  const queue = [from]
  for (let q = 0; q < queue.length; q++) {
    if (queue[q] === to) break
    for (const n of adj[queue[q]]) {
      if (prev.has(n)) continue
      prev.set(n, queue[q])
      queue.push(n)
    }
  }
  if (!prev.has(to)) return null
  const path: number[] = []
  for (let n = to; n !== -1; n = prev.get(n)!) path.unshift(n)
  return path
}

export function NeuralNetwork() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const parent = canvas?.parentElement
    const ctx = canvas?.getContext("2d")
    if (!canvas || !parent || !ctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Tokens differ in .dark, so re-read them whenever the theme class flips.
    let line = ""
    let ink = ""
    let muted = ""
    let surface = ""
    let hubColor: string[] = []
    const readColors = () => {
      line = cssVar("--border-strong", "#C2C5CC")
      ink = cssVar("--text-primary", "#0E0E10")
      muted = cssVar("--text-muted", "#6B6B70")
      surface = cssVar("--surface-page", "#FFFFFF")
      // The dot tokens are tuned for light surfaces (purple reads ~2.6:1 on
      // neutral-900), so lift them toward white in dark. Canvas-local: the
      // shared dot tokens are untouched.
      const dark = document.documentElement.classList.contains("dark")
      hubColor = MIND_NODES.map((n) => {
        const c = cssVar(DOT_TOKEN[n.dot], "#883A98")
        return dark ? `color-mix(in srgb, ${c} 78%, white)` : c
      })
    }
    readColors()

    let w = 0
    let h = 0
    let phone = false
    let region = { x: 0, y: 0, w: 0, h: 0 }
    let nodes: Node[] = []
    const pulses: Pulse[] = []
    const pointer = { x: -999, y: -999 }
    let raf = 0
    let last = performance.now()
    let clock = 0
    let spawnIn = 0.6
    let visible = true

    const anchor = (i: number) => {
      const m = i === ME_I ? ME : MIND_NODES[i]
      return { x: region.x + m.x * region.w, y: region.y + m.y * region.h }
    }

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = parent.clientWidth
      h = parent.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      phone = w < MOBILE_BREAKPOINT
      // Copy sits left on desktop, above on phones: the network lives in the free area.
      region = phone
        ? { x: 28, y: h - MOBILE_GLOBE_H + 8, w: w - 56, h: MOBILE_GLOBE_H - 40 }
        : { x: w * 0.42, y: 40, w: w * 0.58 - 72, h: h - 96 }
      nodes = [
        ...Array.from({ length: ME_I + 1 }, (_, i) => ({ ...anchor(i), vx: 0, vy: 0, hub: i })),
        ...Array.from({ length: AMBIENT }, () => ({
          x: region.x + Math.random() * region.w,
          y: region.y + Math.random() * region.h,
          vx: (Math.random() - 0.5) * 12,
          vy: (Math.random() - 0.5) * 12,
          hub: -1,
        })),
      ]
      pulses.length = 0
    }

    const draw = (dt: number) => {
      clock += dt
      ctx.clearRect(0, 0, w, h)
      nodes.forEach((n, i) => {
        if (n.hub >= 0) {
          // hubs float gently around their anchor instead of wandering
          const a = anchor(n.hub)
          n.x = a.x + Math.sin(clock * 0.6 + i * 1.7) * 6
          n.y = a.y + Math.cos(clock * 0.5 + i * 2.3) * 6
          return
        }
        n.x += n.vx * dt
        n.y += n.vy * dt
        if (n.x < region.x || n.x > region.x + region.w) n.vx *= -1
        if (n.y < region.y || n.y > region.y + region.h) n.vy *= -1
      })

      // hovered hub (pointer within 20px)
      let hover = -1
      for (let i = 0; i <= ME_I; i++)
        if (Math.hypot(nodes[i].x - pointer.x, nodes[i].y - pointer.y) < 20) hover = i
      const lit = new Set<number>(
        hover === ME_I || (hover >= 0 && hover < ME_I && MIND_NODES[hover].mission)
          ? nodes.slice(0, ME_I + 1).map((_, i) => i)
          : hover >= 0
            ? [hover, ME_I, ...STORY_ADJ[hover]]
            : [],
      )

      // ambient links
      ctx.lineWidth = 1
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i]
          const b = nodes[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d >= LINK) continue
          const near = Math.hypot((a.x + b.x) / 2 - pointer.x, (a.y + b.y) / 2 - pointer.y) < 100
          ctx.globalAlpha = (1 - d / LINK) * (near ? 0.8 : 0.28) * (hover >= 0 ? 0.5 : 1)
          ctx.strokeStyle = near ? ink : line
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }

      // spokes: every field belongs to the centre node. Faint and dashed so they
      // read as "belongs to" and never compete with the story links.
      ctx.setLineDash([2, 5])
      ctx.lineWidth = 1
      ctx.strokeStyle = ink
      for (let i = 0; i < ME_I; i++) {
        ctx.globalAlpha = hover < 0 ? 0.2 : hover === ME_I || hover === i ? 0.75 : 0.06
        ctx.beginPath()
        ctx.moveTo(nodes[ME_I].x, nodes[ME_I].y)
        ctx.lineTo(nodes[i].x, nodes[i].y)
        ctx.stroke()
      }
      ctx.setLineDash([])

      // mission links: faint, in the mission field's own colour
      ctx.lineWidth = 1
      for (const { a, b } of MISSION_LINKS) {
        ctx.globalAlpha = hover < 0 ? 0.14 : hover === a || hover === ME_I ? 0.6 : 0.04
        ctx.strokeStyle = hubColor[a]
        ctx.beginPath()
        ctx.moveTo(nodes[a].x, nodes[a].y)
        ctx.lineTo(nodes[b].x, nodes[b].y)
        ctx.stroke()
      }

      // story links: permanent, gradient between the two fields' colours
      for (const e of EDGES) {
        const a = nodes[e.a]
        const b = nodes[e.b]
        const on = hover < 0 || hover === ME_I || hover === e.a || hover === e.b
        const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
        g.addColorStop(0, hubColor[e.a])
        g.addColorStop(1, hubColor[e.b])
        ctx.globalAlpha = on ? 0.85 : 0.15
        ctx.strokeStyle = g
        ctx.lineWidth = on && hover >= 0 && hover !== ME_I ? 2.5 : 1.5
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }

      // pulses walk the story graph between connected fields
      spawnIn -= dt
      if (spawnIn <= 0 && pulses.length < 3 && !reduced && EDGES.length) {
        spawnIn = 1.1
        for (let tries = 0; tries < 6; tries++) {
          const a = Math.floor(Math.random() * MIND_NODES.length)
          const b = Math.floor(Math.random() * MIND_NODES.length)
          const path = a === b ? null : bfs(STORY_ADJ, a, b)
          if (path) {
            pulses.push({ path, d: 0, color: hubColor[a] })
            break
          }
        }
      }
      for (let p = pulses.length - 1; p >= 0; p--) {
        const pulse = pulses[p]
        pulse.d += PULSE_SPEED * dt
        const pts = pulse.path.map((i) => nodes[i])
        const lens = pts.slice(1).map((n, k) => Math.hypot(n.x - pts[k].x, n.y - pts[k].y))
        const total = lens.reduce((s, v) => s + v, 0)
        if (pulse.d - TRAIL > total) {
          pulses.splice(p, 1)
          continue
        }
        // walk the polyline, drawing only the [d - TRAIL, d] window
        ctx.globalAlpha = 1
        ctx.strokeStyle = pulse.color
        ctx.lineWidth = 3
        let at = 0
        for (let k = 0; k < lens.length; k++) {
          const s0 = Math.max(pulse.d - TRAIL - at, 0)
          const s1 = Math.min(pulse.d - at, lens[k])
          if (s1 > s0) {
            const ux = (pts[k + 1].x - pts[k].x) / lens[k]
            const uy = (pts[k + 1].y - pts[k].y) / lens[k]
            ctx.beginPath()
            ctx.moveTo(pts[k].x + ux * s0, pts[k].y + uy * s0)
            ctx.lineTo(pts[k].x + ux * s1, pts[k].y + uy * s1)
            ctx.stroke()
          }
          at += lens[k]
        }
      }

      // nodes + labels
      ctx.font = `500 ${phone ? 10 : 11}px var(--font-jetbrains-mono), monospace`
      ctx.textBaseline = "middle"
      const label = (text: string, x: number, y: number, flip: boolean, color: string, center = false) => {
        ctx.textAlign = center ? "center" : flip ? "right" : "left"
        ctx.lineJoin = "round"
        ctx.lineWidth = 4
        ctx.strokeStyle = surface // halo so links don't strike through the text
        ctx.strokeText(text, x, y)
        ctx.fillStyle = color
        ctx.fillText(text, x, y)
        ctx.textAlign = "left"
      }
      nodes.forEach((n) => {
        if (n.hub >= 0) return
        ctx.globalAlpha = hover >= 0 ? 0.25 : 0.5
        ctx.fillStyle = muted
        ctx.beginPath()
        ctx.arc(n.x, n.y, 2.5, 0, Math.PI * 2)
        ctx.fill()
      })
      MIND_NODES.forEach((m, i) => {
        const n = nodes[i]
        ctx.globalAlpha = hover < 0 || lit.has(i) ? 1 : 0.3
        ctx.beginPath()
        ctx.arc(n.x, n.y, HUB_R, 0, Math.PI * 2)
        if (m.studying) {
          ctx.fillStyle = surface
          ctx.fill()
          ctx.lineWidth = 2.5
          ctx.strokeStyle = hubColor[i]
          ctx.stroke()
        } else {
          ctx.fillStyle = hubColor[i]
          ctx.fill()
        }
        const text = (phone ? m.short : m.label).toUpperCase()
        const flip = n.x + 14 + ctx.measureText(text).width > w - 8 // keep the label on-canvas
        label(text, flip ? n.x - 14 : n.x + 14, n.y, flip, ink)
      })

      // the centre node: solid ink with a faint outer ring, label underneath
      {
        const n = nodes[ME_I]
        ctx.globalAlpha = 1
        ctx.fillStyle = ink
        ctx.beginPath()
        ctx.arc(n.x, n.y, ME_R, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 0.3
        ctx.strokeStyle = ink
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(n.x, n.y, ME_R + 6, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1
        label((phone ? ME.short : ME.label).toUpperCase(), n.x, n.y + ME_R + 18, false, ink, true)
      }

      // hover caption: why this field connects to its neighbours
      if (hover >= 0) {
        ctx.globalAlpha = 1
        const lines =
          hover === ME_I
            ? [ME.tagline]
            : [
                ...(MIND_NODES[hover].mission ? [MIND_NODES[hover].mission as string] : []),
                ...EDGES.filter((e) => e.a === hover || e.b === hover).map((e) => {
                  const other = MIND_NODES[e.a === hover ? e.b : e.a]
                  return `↔ ${other.short}: ${e.why}`
                }),
              ]
        const n = nodes[hover]
        const widest = Math.max(0, ...lines.map((l) => ctx.measureText(l).width))
        const flip = n.x + 14 + widest > w - 8
        lines.forEach((l, k) => label(l, flip ? n.x - 14 : n.x + 14, n.y + (hover === ME_I ? 48 : 18) + k * 15, flip, muted))
      }
      ctx.globalAlpha = 1
    }

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (visible) draw(dt)
      raf = requestAnimationFrame(tick)
    }

    layout()
    if (reduced) draw(0)
    else raf = requestAnimationFrame(tick)

    const ro = new ResizeObserver(() => {
      layout()
      if (reduced) draw(0)
    })
    ro.observe(parent)
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas)
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
      if (reduced) draw(0)
    }
    window.addEventListener("pointermove", move)
    const mo = new MutationObserver(() => {
      readColors()
      if (reduced) draw(0)
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      window.removeEventListener("pointermove", move)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
