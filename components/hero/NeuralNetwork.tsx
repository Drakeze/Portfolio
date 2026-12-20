"use client"

// SPIKE (throwaway): connectivity-and-pathing hero. Hubs use the dot-system
// colours; pulses travel the shortest path between hubs (BFS over live links).
import { useEffect, useRef } from "react"

import { MOBILE_BREAKPOINT, MOBILE_GLOBE_H } from "./constants"

const HUBS = [
  { label: "Work", token: "--dot-client" },
  { label: "Products", token: "--dot-product" },
  { label: "Tools", token: "--dot-tool" },
  { label: "Architecture", token: "--dot-architecture" },
]
const NODES = 56
const LINK = 150 // px: max distance for a link
const PULSE_SPEED = 240 // px/s
const TRAIL = 140 // px

type Node = { x: number; y: number; vx: number; vy: number; hub: number }
type Pulse = { path: number[]; d: number; color: string }

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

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
      hubColor = HUBS.map((h) => {
        const c = cssVar(h.token, "#883A98")
        return dark ? `color-mix(in srgb, ${c} 78%, white)` : c
      })
    }
    readColors()

    let w = 0
    let h = 0
    let region = { x: 0, y: 0, w: 0, h: 0 }
    let nodes: Node[] = []
    const pulses: Pulse[] = []
    const pointer = { x: -999, y: -999 }
    let raf = 0
    let last = performance.now()
    let spawnIn = 0.6
    let visible = true

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = parent.clientWidth
      h = parent.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Copy sits left on desktop, above on phones: the network lives in the free area.
      region =
        w >= MOBILE_BREAKPOINT
          ? { x: w * 0.42, y: 24, w: w * 0.58 - 24, h: h - 48 }
          : { x: 16, y: h - MOBILE_GLOBE_H, w: w - 32, h: MOBILE_GLOBE_H - 16 }
      nodes = Array.from({ length: NODES }, (_, i) => ({
        x: region.x + Math.random() * region.w,
        y: region.y + Math.random() * region.h,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 14,
        hub: i < HUBS.length ? i : -1,
      }))
      pulses.length = 0
    }

    const links = () => {
      const adj: number[][] = nodes.map(() => [])
      const pairs: [number, number][] = []
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++)
          if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < LINK) {
            adj[i].push(j)
            adj[j].push(i)
            pairs.push([i, j])
          }
      return { adj, pairs }
    }

    const bfs = (adj: number[][], from: number, to: number) => {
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

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h)
      for (const n of nodes) {
        const s = n.hub >= 0 ? 0.5 : 1
        n.x += n.vx * dt * s
        n.y += n.vy * dt * s
        if (n.x < region.x || n.x > region.x + region.w) n.vx *= -1
        if (n.y < region.y || n.y > region.y + region.h) n.vy *= -1
      }
      const { adj, pairs } = links()

      ctx.lineWidth = 1
      for (const [i, j] of pairs) {
        const a = nodes[i]
        const b = nodes[j]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        const near = Math.hypot((a.x + b.x) / 2 - pointer.x, (a.y + b.y) / 2 - pointer.y) < 120
        ctx.globalAlpha = (1 - d / LINK) * (near ? 0.9 : 0.35)
        ctx.strokeStyle = near ? ink : line
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }

      spawnIn -= dt
      if (spawnIn <= 0 && pulses.length < 3 && !reduced) {
        spawnIn = 1.1
        const a = Math.floor(Math.random() * HUBS.length)
        const b = (a + 1 + Math.floor(Math.random() * (HUBS.length - 1))) % HUBS.length
        const path = bfs(adj, a, b)
        if (path) pulses.push({ path, d: 0, color: hubColor[a] })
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
        ctx.lineWidth = 2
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

      ctx.globalAlpha = 1
      ctx.font = "500 11px var(--font-jetbrains-mono), monospace"
      ctx.textBaseline = "middle"
      nodes.forEach((n, i) => {
        const hub = n.hub >= 0
        ctx.fillStyle = hub ? hubColor[n.hub] : muted
        ctx.globalAlpha = hub ? 1 : 0.55
        ctx.beginPath()
        ctx.arc(n.x, n.y, hub ? 7 : 2.5, 0, Math.PI * 2)
        ctx.fill()
        if (hub) {
          ctx.globalAlpha = 1
          ctx.fillStyle = ink
          const text = HUBS[i].label.toUpperCase()
          const flip = n.x + 14 + ctx.measureText(text).width > w - 8 // keep the label on-canvas
          ctx.textAlign = flip ? "right" : "left"
          const tx = flip ? n.x - 14 : n.x + 14
          ctx.strokeStyle = surface // halo so links don't strike through the label
          ctx.lineWidth = 4
          ctx.lineJoin = "round"
          ctx.strokeText(text, tx, n.y)
          ctx.fillText(text, tx, n.y)
          ctx.textAlign = "left"
        }
      })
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
