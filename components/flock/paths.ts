/**
 * The signs the flock can draw, as plain polylines in a [-1, 1] box (y up).
 * No browser or three.js imports: the server renders the same data as an SVG
 * line drawing (see FlockSpot), which is the fallback without WebGL.
 */

export type Pt = [number, number]
/** Tints: 0 bone, 1 violet, 2 petrol, 3 straw */
export type Tint = 0 | 1 | 2 | 3

export interface FlowPath {
  pts: Pt[]
  closed: boolean
  /** laps per second */
  speed: number
  /** half width of the stream, in box units */
  width: number
  /** share of the flock */
  weight: number
  tint: Tint
  /** share of birds in this stream that get the straw tint instead */
  spark?: number
  /** depth offset, so crossing streams pass over and under each other */
  z?: number
}

export type SignName = 'uncappd' | 'metafix' | 'floor13' | 'formulagod' | 'getmoneymap' | 'seo'
export type FormName = SignName | 'classified' | 'mark' | 'name' | 'wires' | 'murmur' | 'word'

const TAU = Math.PI * 2

const sample = (n: number, f: (t: number) => Pt): Pt[] => Array.from({ length: n }, (_, i) => f(i / (n - 1)))

const circle = (cx: number, cy: number, r: number): Pt[] =>
  sample(49, (t) => [cx + Math.cos(t * TAU) * r, cy + Math.sin(t * TAU) * r])

/** Closed Catmull-Rom through the given corners. */
function smoothLoop(k: Pt[], per = 14): Pt[] {
  const out: Pt[] = []
  const n = k.length
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [k[(i - 1 + n) % n], k[i], k[(i + 1) % n], k[(i + 2) % n]]
    for (let s = 0; s < per; s++) {
      const t = s / per
      const f = (p: 0 | 1) =>
        0.5 *
        (2 * b[p] +
          (c[p] - a[p]) * t +
          (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * t * t +
          (3 * b[p] - a[p] - 3 * c[p] + d[p]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  out.push(out[0])
  return out
}

const smooth = (x: number) => x * x * (3 - 2 * x)

// Two crowds trading places on one endless loop: crew one way, sponsors the other.
const loop = (dir: 1 | -1, scale: number): Pt[] =>
  sample(97, (t) => {
    const a = dir * t * TAU
    const d = 1 + Math.sin(a) ** 2
    return [(scale * 1.0 * Math.cos(a)) / d, (scale * 1.25 * Math.sin(a) * Math.cos(a)) / d]
  })

// A made-up circuit, on purpose: fast right side, tight infield, one hairpin.
const circuit = smoothLoop([
  [-0.92, -0.3], [-0.78, 0.34], [-0.42, 0.62], [-0.08, 0.36], [0.16, 0.12], [0.42, 0.3], [0.52, 0.66],
  [0.84, 0.6], [0.94, 0.14], [0.8, -0.34], [0.46, -0.44], [0.18, -0.3], [-0.06, -0.52], [-0.4, -0.7], [-0.74, -0.66],
])

// One income stream that splits into three: money leaving, drawn to scale.
const split = (y0: number, y1: number): Pt[] =>
  sample(64, (t) => [-1 + 2 * t, y0 + (y1 - y0) * smooth(Math.min(1, Math.max(0, (t - 0.28) / 0.5)))])

const mainLine = sample(40, (t): Pt => [-0.42, -0.98 + 1.96 * t])
const branch = sample(80, (t): Pt => {
  if (t < 0.32) return [-0.42 + 0.84 * smooth(t / 0.32), -0.62 + 0.42 * (t / 0.32)]
  if (t < 0.62) return [0.42, -0.2 + 0.36 * ((t - 0.32) / 0.3)]
  return [0.42 - 0.84 * smooth((t - 0.62) / 0.38), 0.16 + 0.46 * ((t - 0.62) / 0.38)]
})

// A lift with its doors half open, and somebody's handwritten 13 behind them.
const arc = (cx: number, cy: number, r: number, from: number, to: number): Pt[] =>
  sample(25, (t) => [cx + Math.cos(from + (to - from) * t) * r, cy + Math.sin(from + (to - from) * t) * r])
const portal: Pt[] = [[-0.62, -0.9], [-0.62, 0.58], [0.62, 0.58], [0.62, -0.9], [-0.62, -0.9]]
const arrow = (cx: number, up: 1 | -1): Pt[] =>
  [[cx - 0.15, 0.85 - up * 0.11], [cx, 0.85 + up * 0.13], [cx + 0.15, 0.85 - up * 0.11], [cx - 0.15, 0.85 - up * 0.11]]
const three: Pt[] = [...arc(0.09, 0.0, 0.125, Math.PI * 0.85, -Math.PI * 0.45), ...arc(0.09, -0.28, 0.155, Math.PI * 0.45, -Math.PI * 0.85)]

export const signs: Record<SignName, FlowPath[]> = {
  uncappd: [
    { pts: loop(1, 1), closed: true, speed: 0.075, width: 0.075, weight: 0.52, tint: 0, z: 0.35, spark: 0.05 },
    { pts: loop(-1, 0.86), closed: true, speed: 0.09, width: 0.06, weight: 0.48, tint: 1, z: -0.35 },
  ],
  metafix: [
    { pts: mainLine, closed: false, speed: 0.12, width: 0.045, weight: 0.3, tint: 0 },
    { pts: branch, closed: false, speed: 0.14, width: 0.045, weight: 0.34, tint: 2, z: 0.2 },
    { pts: circle(-0.42, -0.62, 0.13), closed: true, speed: 0.2, width: 0.03, weight: 0.12, tint: 0 },
    { pts: circle(0.42, -0.02, 0.13), closed: true, speed: -0.2, width: 0.03, weight: 0.12, tint: 3 },
    { pts: circle(-0.42, 0.62, 0.13), closed: true, speed: 0.2, width: 0.03, weight: 0.12, tint: 2 },
  ],
  floor13: [
    { pts: portal, closed: true, speed: 0.05, width: 0.035, weight: 0.42, tint: 0 },
    { pts: [[-0.38, -0.84], [-0.38, 0.52]], closed: false, speed: 0.1, width: 0.035, weight: 0.12, tint: 2, z: 0.15 },
    { pts: [[0.38, 0.52], [0.38, -0.84]], closed: false, speed: 0.1, width: 0.035, weight: 0.12, tint: 2, z: 0.15 },
    { pts: arrow(-0.22, 1), closed: true, speed: 0.1, width: 0.02, weight: 0.07, tint: 0 },
    { pts: arrow(0.22, -1), closed: true, speed: 0.1, width: 0.02, weight: 0.07, tint: 0 },
    { pts: [[-0.25, 0.02], [-0.16, 0.12], [-0.16, -0.43]], closed: false, speed: 0.14, width: 0.025, weight: 0.07, tint: 3, z: -0.2 },
    { pts: three, closed: false, speed: 0.12, width: 0.025, weight: 0.13, tint: 3, z: -0.2 },
  ],
  formulagod: [{ pts: circuit, closed: true, speed: 0.11, width: 0.05, weight: 1, tint: 0, spark: 0.14 }],
  getmoneymap: [
    { pts: split(0.17, 0.72), closed: false, speed: 0.15, width: 0.09, weight: 0.24, tint: 2 },
    { pts: split(0.0, 0.05), closed: false, speed: 0.13, width: 0.16, weight: 0.46, tint: 3 },
    { pts: split(-0.2, -0.66), closed: false, speed: 0.14, width: 0.11, weight: 0.3, tint: 1 },
  ],
  seo: [
    { pts: circle(-0.18, 0.2, 0.62), closed: true, speed: 0.06, width: 0.055, weight: 0.78, tint: 0 },
    { pts: [[0.28, -0.26], [0.4, -0.38], [0.6, -0.58], [0.84, -0.82]], closed: false, speed: 0.4, width: 0.06, weight: 0.22, tint: 1 },
  ],
}

/** The logo's two blades, 48x48 viewBox mapped to [-1, 1]. */
const blade = (p: Pt[]): Pt[] => p.map(([x, y]) => [(x - 24) / 21, (24 - y) / 21])
export const markBlades: { pts: Pt[]; tint: Tint }[] = [
  { pts: blade([[3, 6], [14, 6], [23, 33], [17, 42]]), tint: 0 },
  { pts: blade([[45, 6], [34, 6], [25, 33], [31, 42]]), tint: 1 },
]

/** Three struck-out lines of text. */
export const redaction: { x0: number; x1: number; y: number; h: number }[] = [
  { x0: -1, x1: 0.9, y: 0.36, h: 0.105 },
  { x0: -1, x1: 0.46, y: 0, h: 0.105 },
  { x0: -1, x1: 0.72, y: -0.36, h: 0.105 },
]

export const toSvg = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * 100).toFixed(1)} ${(-y * 100).toFixed(1)}`).join('')
