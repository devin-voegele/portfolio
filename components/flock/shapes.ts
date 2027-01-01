import { markBlades, redaction, signs, type FormName, type Pt, type SignName } from './paths'
import type { Spot } from './store'

/**
 * Turns a form into one RGBA float per bird.
 *
 *   mode hover  x, y in the box, z depth
 *   mode perch  same, wings folded, sits still
 *   mode flow   x = start along the path, y = path row, z = offset across it
 *   mode roam   joins the murmuration in the background
 *
 * w packs mode, tint and wingspan: mode * 4 + tint + px / 160.
 */
export const SIDE = 72 // 72 * 72 = 5184 birds at most
export const MAX_BIRDS = SIDE * SIDE
export const PATH_ROWS = 20 // one per stream, also the size of uInfo in shaders.ts
export const PATH_COLS = 128

export const HOVER = 0
const PERCH = 1
const FLOW = 2
export const ROAM = 3

export const pack = (mode: number, tint: number, px: number) => mode * 4 + tint + Math.min(158, px) / 160

export function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ── Path atlas: every flow path resampled to even spacing ───────────── */

export interface Atlas {
  data: Float32Array
  /** speed, closed (0/1), width, z */
  info: Float32Array
  rowOf: Record<SignName, number>
}

function resample(pts: Pt[], n: number): Pt[] {
  const len = [0]
  for (let i = 1; i < pts.length; i++)
    len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = len[len.length - 1]
  let k = 1
  return Array.from({ length: n }, (_, i) => {
    const d = (i / (n - 1)) * total
    while (k < pts.length - 1 && len[k] < d) k++
    const f = (d - len[k - 1]) / Math.max(1e-6, len[k] - len[k - 1])
    return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f]
  })
}

export function buildAtlas(): Atlas {
  const data = new Float32Array(PATH_COLS * PATH_ROWS * 4)
  const info = new Float32Array(PATH_ROWS * 4)
  const rowOf = {} as Atlas['rowOf']
  let row = 0
  for (const name of Object.keys(signs) as SignName[]) {
    rowOf[name] = row
    for (const p of signs[name]) {
      resample(p.pts, PATH_COLS).forEach(([x, y], i) => data.set([x, y, 0, 0], (row * PATH_COLS + i) * 4))
      info.set([p.speed, p.closed ? 1 : 0, p.width, p.z ?? 0], row * 4)
      row++
    }
  }
  return { data, info, rowOf }
}

/* ── Forms ───────────────────────────────────────────────────────────── */

const inside = (pts: Pt[], x: number, y: number) => {
  let hit = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/**
 * Even coverage: one jittered point per grid cell that lands on the shape. The
 * cell size is searched so the number of cells matches the number of birds.
 */
export function scatter(n: number, w: number, h: number, hit: (x: number, y: number) => boolean, rnd: () => number): Pt[] {
  let lo = 0.5
  let hi = Math.max(w, h)
  let best: Pt[] = []
  for (let k = 0; k < 14; k++) {
    const c = (lo + hi) / 2
    const pts: Pt[] = []
    for (let y = c / 2; y < h; y += c)
      for (let x = c / 2; x < w; x += c) {
        const px = x + (rnd() - 0.5) * c * 0.7
        const py = y + (rnd() - 0.5) * c * 0.7
        if (hit(px, py)) pts.push([px, py])
      }
    if (pts.length > n) lo = c
    else {
      hi = c
      best = pts
    }
  }
  for (let i = best.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[best[i], best[j]] = [best[j], best[i]]
  }
  return best
}

/**
 * The surname, sampled from the letters exactly where the browser put them.
 * The dots of the Ö are left out of the letterform: two larger birds are the dots.
 */
function nameForm(out: Float32Array, n: number, el: HTMLElement, rnd: () => number) {
  const box = el.getBoundingClientRect()
  const cs = getComputedStyle(el)
  const c = document.createElement('canvas')
  c.width = Math.ceil(box.width)
  c.height = Math.ceil(box.height)
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g || !c.width || !c.height) return
  const stretch = parseFloat(cs.fontStretch) || 100
  const keyword =
    stretch <= 55 ? 'ultra-condensed' : stretch <= 68 ? 'extra-condensed' : stretch <= 80 ? 'condensed'
      : stretch <= 93 ? 'semi-condensed' : stretch <= 106 ? 'normal' : stretch <= 118 ? 'semi-expanded'
        : stretch <= 137 ? 'expanded' : 'extra-expanded'
  g.font = `${cs.fontWeight} ${keyword} ${cs.fontSize} ${cs.fontFamily}`
  g.fillStyle = '#fff'
  g.textBaseline = 'alphabetic'

  const dots: Pt[] = []
  el.querySelectorAll<HTMLElement>('[data-letter]').forEach((l) => {
    const r = l.getBoundingClientRect()
    const ch = l.dataset.letter ?? ''
    const m = g.measureText(ch)
    const line = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent
    const base = r.top - box.top + (r.height - line) / 2 + m.fontBoundingBoxAscent
    const x = r.left - box.left
    if (ch === 'Ö') {
      g.fillText('O', x + (r.width - g.measureText('O').width) / 2, base)
      const cap = g.measureText('O').actualBoundingBoxAscent
      const size = parseFloat(cs.fontSize)
      for (const s of [-1, 1]) dots.push([x + r.width / 2 + s * r.width * 0.17, base - cap - size * 0.105])
    } else g.fillText(ch, x, base)
  })

  const px = g.getImageData(0, 0, c.width, c.height).data
  const hit = (x: number, y: number) => {
    const xi = x | 0
    const yi = y | 0
    return xi >= 0 && yi >= 0 && xi < c.width && yi < c.height && px[(yi * c.width + xi) * 4 + 3] > 120
  }
  const pts = scatter(n - 2, c.width, c.height, hit, rnd)
  const nx = (x: number) => (x / box.width) * 2 - 1
  const ny = (y: number) => 1 - (y / box.height) * 2
  // birds just overlap their neighbours, whatever the letters' size on screen
  let ink = 0
  for (let i = 3; i < px.length; i += 16) if (px[i] > 120) ink += 4
  const span = Math.max(4.5, Math.sqrt(ink / Math.max(1, pts.length)) * 2.5)
  dots.forEach(([x, y], i) => out.set([nx(x), ny(y), 0.15, pack(HOVER, 3, parseFloat(cs.fontSize) * 0.3)], i * 4))
  pts.forEach(([x, y], i) =>
    out.set([nx(x), ny(y), (rnd() - 0.5) * 0.2, pack(HOVER, rnd() < 0.05 ? 1 : 0, span)], (i + 2) * 4),
  )
}

/** Birds sitting along every [data-wire] inside the element, in little groups. */
function wiresForm(out: Float32Array, n: number, el: HTMLElement, rnd: () => number) {
  const box = el.getBoundingClientRect()
  const wires = [...el.querySelectorAll<HTMLElement>('[data-wire]')]
  const seats: Pt[] = []
  const size = Math.min(40, 22 + box.width * 0.012) // px
  for (const w of wires) {
    const r = w.getBoundingClientRect()
    const y = r.top + r.height / 2 - box.top
    // keep words clear: nobody sits on top of a label
    const taken = [...el.querySelectorAll<HTMLElement>('[data-no-perch]')]
      .map((t) => t.getBoundingClientRect())
      .filter((t) => t.bottom > r.top - size && t.top < r.bottom + 4)
    let x = r.left + 20
    while (x < r.right - 20) {
      const group = 1 + Math.floor(rnd() * rnd() * 9)
      for (let i = 0; i < group && x < r.right - 20; i++) {
        if (!taken.some((t) => x > t.left - size && x < t.right + size)) seats.push([x - box.left, y])
        x += size * (0.75 + rnd() * 0.35)
      }
      x += 24 + rnd() * rnd() * 220
    }
  }
  for (let i = seats.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[seats[i], seats[j]] = [seats[j], seats[i]]
  }
  // Lines a visitor drew ([data-drawn], px in their svg) come after the wires, so
  // whoever already sits stays put. Nobody can hold on where a line gets steep.
  for (const p of el.querySelectorAll<SVGPathElement>('[data-drawn]')) {
    const at = (p.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
    const pts = (p.dataset.drawn as string).split(' ').map((q) => q.split(',').map(Number) as Pt)
    let wait = size * 0.4
    for (let i = 1; i < pts.length; i++) {
      const [dx, dy] = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]
      const d = Math.hypot(dx, dy)
      if ((wait -= d) > 0) continue
      if (Math.abs(dy) < d * 0.78) seats.push([pts[i][0] + at.left - box.left, pts[i][1] + at.top - box.top])
      wait = size * (0.72 + rnd() * 0.4 + (rnd() < 0.16 ? 1.6 : 0))
    }
  }
  const look = rng(11) // of its own, so nobody changes colour when seats are added
  seats.slice(0, n).forEach(([x, y], i) => {
    const t = look()
    const tint = t < 0.1 ? 3 : t < 0.26 ? 1 : 0
    out.set([(x / box.width) * 2 - 1, 1 - (y / box.height) * 2, 0, pack(PERCH, tint, size * (0.88 + look() * 0.24))], i * 4)
  })
}

/** `unit` is the wingspan in px of an ordinary bird in open flight. */
export function buildForm(form: FormName, spot: Spot | null, n: number, atlas: Atlas, unit: number): Float32Array {
  const rnd = rng(form.length * 97 + form.charCodeAt(0))
  const out = new Float32Array(MAX_BIRDS * 4)
  // everyone roams unless the form gives them somewhere to be
  for (let i = 0; i < MAX_BIRDS; i++) out.set([rnd() * 2 - 1, 0, 0, pack(ROAM, rnd() < 0.12 ? 1 : 0, unit * 0.9)], i * 4)

  if (form === 'name' && spot) nameForm(out, n, spot.el, rnd)
  else if (form === 'wires' && spot) wiresForm(out, n, spot.el, rnd)
  else if (form === 'mark') {
    markBlades.forEach((b, k) => {
      const count = Math.floor(n / 2)
      const pts = scatter(count, 200, 200, (x, y) => inside(b.pts, x / 100 - 1, 1 - y / 100), rnd)
      pts.forEach(([x, y], i) =>
        out.set([x / 100 - 1, 1 - y / 100, (rnd() - 0.5) * 0.5, pack(HOVER, b.tint, unit * 1.05)], (k * count + i) * 4),
      )
    })
    out.set([0, -1.08, 0, pack(HOVER, 3, unit * 3)], 0) // the one out in front
  } else if (form === 'classified') {
    const area = redaction.reduce((s, r) => s + (r.x1 - r.x0) * r.h, 0)
    let i = 0
    for (const r of redaction) {
      const w = r.x1 - r.x0
      const pts = scatter(Math.floor((n * w * r.h) / area), w * 200, r.h * 400, () => true, rnd)
      for (const [x, y] of pts) {
        if (i >= n) break
        out.set([r.x0 + x / 200, r.y + r.h - y / 200, (rnd() - 0.5) * 0.2, pack(HOVER, rnd() < 0.06 ? 1 : 0, unit * 1.05)], i++ * 4)
      }
    }
  } else if (form in signs) {
    const list = signs[form as SignName]
    const row0 = atlas.rowOf[form as SignName]
    const total = list.reduce((s, p) => s + p.weight, 0)
    let i = 0
    list.forEach((p, k) => {
      const count = k === list.length - 1 ? n - i : Math.floor((n * p.weight) / total)
      for (let j = 0; j < count; j++, i++) {
        // bunch slightly toward the middle of the stream
        const across = (rnd() + rnd() - 1) * 1.15
        const tint = p.spark && rnd() < p.spark ? 3 : p.tint
        out.set([rnd(), row0 + k, across, pack(FLOW, tint, unit * (0.95 + rnd() * 0.3))], i * 4)
      }
    })
    if (form === 'seo') out.set([-0.18, 0.2, 0.2, pack(HOVER, 3, unit * 5)], 0) // found it
  }
  return out
}
