import { HOVER, MAX_BIRDS, ROAM, pack, rng, scatter } from './shapes'
import type { Pt } from './paths'

/**
 * Writing as you type. Every letter keeps its own squad: a new one is filled by
 * birds dropping out of the background, a deleted one lets its birds go, and the
 * letters in between do not move. Points come in a fixed order in which any
 * first part is already evenly spread, so a squad can shrink without a reshuffle.
 */
interface Glyph {
  pts: Pt[] // in em, from the letter's left edge and baseline
  area: number // inked em²
}
interface Slot {
  ch: string
  ids: number[]
}

const PER_EM = 1500 // most birds per em² of ink, so one letter does not take everyone
const CELL = 120 // px the glyph is sampled at

const glyphs = new Map<string, Glyph>()
let slots: Slot[] = []
let pool: number[] = []
let total = 0

function spread(pts: Pt[]): Pt[] {
  const far = pts.map(() => Infinity)
  const out: Pt[] = []
  let k = 0
  for (let n = 0; n < pts.length; n++) {
    const [x, y] = pts[k]
    out.push(pts[k])
    far[k] = -1
    let next = 0
    for (let i = 0; i < pts.length; i++) {
      if (far[i] < 0) continue
      far[i] = Math.min(far[i], (pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2)
      if (far[i] > far[next] || far[next] < 0) next = i
    }
    k = next
  }
  return out
}

function glyph(ch: string, font: string): Glyph {
  const key = font + ch
  const known = glyphs.get(key)
  if (known) return known
  const c = document.createElement('canvas')
  const g = c.getContext('2d', { willReadFrequently: true })
  let made: Glyph = { pts: [], area: 0 }
  if (g && ch.trim()) {
    g.font = font
    c.width = Math.ceil(g.measureText(ch).width) + 8
    c.height = Math.ceil(CELL * 1.5)
    g.font = font
    g.fillText(ch, 0, CELL * 1.1)
    const px = g.getImageData(0, 0, c.width, c.height).data
    let ink = 0
    for (let i = 3; i < px.length; i += 4) if (px[i] > 120) ink++
    const area = ink / CELL / CELL
    const hit = (x: number, y: number) => x >= 0 && y >= 0 && x < c.width && y < c.height && px[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120
    const pts = scatter(Math.ceil(area * PER_EM), c.width, c.height, hit, rng(ch.charCodeAt(0)))
    made = { area, pts: spread(pts).map(([x, y]) => [x / CELL, y / CELL - 1.1]) }
  }
  glyphs.set(key, made)
  return made
}

export function wordForm(el: HTMLElement, n: number, unit: number): Float32Array {
  const out = new Float32Array(MAX_BIRDS * 4)
  const rnd = rng(7)
  for (let i = 0; i < MAX_BIRDS; i++) out.set([rnd() * 2 - 1, 0, 0, pack(ROAM, rnd() < 0.12 ? 1 : 0, unit * 0.9)], i * 4)

  if (total !== n) {
    total = n
    slots = []
    pool = Array.from({ length: n }, (_, i) => i).sort(() => rnd() - 0.5)
  }
  const spans = [...el.querySelectorAll<HTMLElement>('[data-letter]')]
  const word = spans.map((s) => s.dataset.letter ?? '')

  // letters that are still there keep their squad, from both ends inwards
  let head = 0
  while (head < word.length && head < slots.length && slots[head].ch === word[head]) head++
  let tail = 0
  while (tail < Math.min(word.length, slots.length) - head && slots[slots.length - 1 - tail].ch === word[word.length - 1 - tail]) tail++
  slots.slice(head, slots.length - tail).forEach((s) => pool.unshift(...s.ids))
  slots = [
    ...slots.slice(0, head),
    ...word.slice(head, word.length - tail).map((ch) => ({ ch, ids: [] as number[] })),
    ...slots.slice(slots.length - tail, slots.length),
  ]
  if (!spans.length) return out

  const cs = getComputedStyle(spans[0])
  const size = parseFloat(cs.fontSize)
  const font = `${cs.fontWeight} ${CELL}px ${cs.fontFamily}`
  const shapes = word.map((ch) => glyph(ch, font))
  const area = shapes.reduce((s, g) => s + g.area, 0)
  const density = Math.min(PER_EM * (n / MAX_BIRDS), (n * 0.94) / Math.max(area, 1e-3))
  const need = shapes.map((g) => Math.min(g.pts.length, Math.floor(g.area * density)))
  slots.forEach((s, i) => s.ids.length > need[i] && pool.unshift(...s.ids.splice(need[i])))
  slots.forEach((s, i) => {
    while (s.ids.length < need[i] && pool.length) s.ids.push(pool.pop() as number)
  })

  const box = el.getBoundingClientRect()
  const g = document.createElement('canvas').getContext('2d')
  if (!g) return out
  g.font = font
  const m = g.measureText('H')
  const up = (m.fontBoundingBoxAscent / CELL) * size
  const line = up + (m.fontBoundingBoxDescent / CELL) * size
  const span = Math.max(4.5, (size / Math.sqrt(density)) * 2.5)
  slots.forEach((s, i) => {
    const r = spans[i].getBoundingClientRect()
    const base = r.top - box.top + (r.height - line) / 2 + up
    s.ids.forEach((id, k) => {
      const [x, y] = shapes[i].pts[k]
      const nx = ((r.left - box.left + x * size) / box.width) * 2 - 1
      const ny = 1 - ((base + y * size) / box.height) * 2
      out.set([nx, ny, (rnd() - 0.5) * 0.2, pack(HOVER, k % 19 === 0 ? 1 : 0, span)], id * 4)
    })
  })
  return out
}

