/**
 * What moves on the laptop's screen. The hero and the six steps are the real thing,
 * rebuilt from the layers and the motion of the new uncappd.ch; the sections between
 * them are pictures of the page that simply scroll. Everything is laid out for a
 * 1440 x 900 window, the model does the scaling.
 */
import { gsap } from '@/lib/gsap'
import { SKYLINE, Word } from './letters'

export const W = 1440
export const H = 900
const PAD = 49

const sky = '#8fcbee'
const red = '#d52b16'
const paper = '#f4f6f5'
const night = '#0f1a33'
const ink = '#0f1316'

const STEP = 620 // scroll per chapter
const CLIMB = 1900 // scroll for all six steps
const OVER = 150 // the biker's head reaches up into the chapter above

const heights = {
  hero: 2115,
  intro: 2113,
  chapters: H + STEP * 4 + 160,
  sides: 2611,
  stairs: H + CLIMB,
  score: 2524,
  before: H + 700,
  join: 2139,
}
type Part = keyof typeof heights
export const layout = {} as Record<Part, { top: number; h: number }>
let end = 0
for (const k of Object.keys(heights) as Part[]) {
  const top = k === 'sides' ? end - OVER : end
  layout[k] = { top, h: heights[k] }
  end = top + heights[k]
}

export const chapters = ['alarm', 'matterhorn', 'worlds', 'link', 'harpy'] as const
export const stairs = [252, 306, 360, 414, 594, 900]

/** The colour the screen throws on the keyboard, from this scroll position on. */
const mid = (p: Part, share = 0) => layout[p].top + layout[p].h * share - H * 0.55
const tones: [number, string][] = [
  [-1, sky],
  [560, red],
  [mid('chapters'), night],
  [mid('chapters') + STEP, red],
  [mid('chapters') + STEP * 2, night],
  [mid('chapters') + STEP * 3, paper],
  [mid('chapters') + STEP * 4, sky],
  [mid('sides', 0.1), red],
  [mid('sides', 0.5), sky],
  [mid('stairs'), paper],
  [mid('score'), night],
  [mid('score', 0.5), red],
  [mid('before'), paper],
  [mid('join'), red],
  [mid('join', 0.56), ink],
]
export const toneAt = (y: number) => {
  let c = sky
  for (const [from, colour] of tones) if (y >= from) c = colour
  return c
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a))
const smooth = (t: number) => t * t * (3 - 2 * t)
const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt))

export interface Pointer { x: number; y: number; on: boolean }

/** The wordmark stands on the ridge, is held down by a line, and breaks through it. */
function hero(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(n: string) => root.querySelector<T>(`[data-u="${n}"]`)!
  const [wordEl, ridge, skier, line, foot, nav] = ['word', 'ridge', 'skier', 'line', 'foot', 'nav'].map((n) => $(n))
  const cap = $<SVGSVGElement>('cap')
  const capPath = cap.firstElementChild as SVGPathElement
  const w = W - PAD * 2
  const word = new Word(wordEl, 'UNCAPPD', Array(7).fill(0.5), w, H)
  word.bleed = PAD + 4

  // each letter stands on the ridge below it, and they climb from left to right
  const rl = -28.8 - PAD
  const rw = 1497.6
  const rh = 394
  const bottom = -115.2
  const mids: number[] = []
  const base: number[] = []
  const rest = word.slots().map(({ x, w: lw }, i) => {
    const s = Array.from({ length: 9 }, (_, k) => SKYLINE[clamp(Math.round(((x + (lw * k) / 8 - rl) / rw) * (SKYLINE.length - 1)), 0, SKYLINE.length - 1)])
    const low = Math.max(...s) * 0.6 + (s.reduce((a, b) => a + b, 0) / s.length) * 0.4
    base[i] = bottom + rh * (1 - low) - 6
    mids[i] = x + lw / 2
    return (H - base[i] - lerp(H * 0.5, 74, Math.pow(i / 6, 0.94))) / H
  })
  word.h = [...rest]
  word.base = [...base]

  /** the line's height on screen, whether it still holds, its bend, and the skier's jump */
  const st = { y: 0, hold: false, jump: 1, bend: 0, order: 7 }
  const flat = (i: number) => (H - base[i] - st.y) / H
  let tl: gsap.core.Timeline | null = null
  let lastP = -1
  let dirty = true

  return {
    /** pressed flat under the line, waiting */
    arm() {
      tl?.kill()
      Object.assign(st, { y: H * 0.665, hold: true, jump: 0, bend: 2, order: 0 })
      word.h = rest.map((_, i) => flat(i))
      word.v.fill(0)
      word.stiff = 150
      word.drag = 9.5
      cap.style.opacity = '1'
      dirty = true
    },
    /** three pushes against the line, each a little stronger, then through */
    release() {
      const y0 = st.y
      tl = gsap.timeline({ onUpdate: () => void (dirty = true) })
      ;[10, 20, 34].forEach((d, k) =>
        tl!
          .to(st, { y: y0 - d, bend: d * 0.9, duration: 0.12, ease: 'power2.out' }, 0.08 + k * 0.2)
          .to(st, { y: y0 - d * 0.25, bend: 2, duration: 0.08, ease: 'power2.in' }, 0.2 + k * 0.2),
      )
      tl.add(() => void (st.hold = false), 0.7)
        .to(st, { y: -40, duration: 0.42, ease: 'power3.in' }, 0.68)
        .to(st, { bend: 0, duration: 0.2 }, 0.7)
        .to(st, { order: 7, duration: 0.34, ease: 'none' }, 0.7)
        .to(st, { jump: 1, duration: 1.25, ease: 'power2.out' }, 0.72)
        .set(cap, { opacity: 0 }, 1.12)
        .add(() => {
          word.stiff = 120
          word.drag = 12
        }, 1.9)
    },
    frame(dt: number, y: number, pointer: Pointer) {
      const p = clamp(y / (heights.hero - H))
      if (p === 1 && lastP === 1) return
      const grow = smooth(span(p, 0.02, 0.6)) * 1.7
      const sink = smooth(span(p, 0.22, 0.72))
      const on = pointer.on && p < 0.3
      word.goal = rest.map((h, i) => {
        if (st.hold || i >= Math.ceil(st.order)) return flat(i)
        const bump = on ? Math.exp(-(((mids[i] - pointer.x + PAD) / ((w / 7) * 1.05)) ** 2)) * 0.2 * span(pointer.y, H * 0.05, H * 0.45) : 0
        return h + bump + grow
      })
      if (st.hold) word.h = [...word.goal]
      const fill = smooth(span(p, 0.46, 0.9))
      const filled = fill !== word.fill
      word.fill = fill
      word.base = base.map((b) => lerp(b, -30, sink))
      if (word.step(dt) || dirty || filled || p !== lastP) word.draw()
      if (cap.style.opacity === '1')
        capPath.setAttribute('d', `M0 ${st.y + st.bend * 0.4}Q${W / 2} ${st.y - st.bend * 0.8} ${W} ${st.y + st.bend * 0.4}`)
      if (dirty || p !== lastP) {
        const j = st.jump
        const fly = smooth(span(p, 0.03, 0.62))
        skier.style.transform = `translate3d(${lerp(-w * 0.24, 0, j) + fly * w * 0.16}px,${lerp(H * 0.42, 0, j) - Math.sin(j * Math.PI) * H * 0.1 - fly * H * 1.15}px,0) rotate(${lerp(-46, 0, j) + fly * 58}deg) scale(${lerp(0.55, 1, j)})`
        skier.style.opacity = String(span(j, 0, 0.06))
        ridge.style.transform = `translate3d(0,${sink * 105}%,0)`
        foot.style.transform = `translate3d(0,${sink * H * 0.5}px,0)`
        line.style.transform = `translate3d(0,${-smooth(span(p, 0.08, 0.5)) * H * 0.7}px,0)`
        nav.style.transform = `translate3d(0,${-smooth(span(p, 0.02, 0.12)) * 80}px,0)`
      }
      lastP = p
      dirty = false
    },
  }
}

/** Pictures on top of each other: the next one rises over the last. */
function wipes(root: HTMLElement, name: string, part: Part, step: number) {
  const pics = [...root.querySelectorAll<HTMLElement>(`[data-u="${name}"]`)]
  let last = -1
  return (y: number) => {
    const t = clamp((y - layout[part].top) / step, 0, pics.length - 1)
    if (t === last) return
    last = t
    pics.forEach((el, i) => {
      const seen = i ? smooth(span(t, i - 0.5, i - 0.02)) : 1
      el.style.clipPath = `inset(${((1 - seen) * 100).toFixed(2)}% 0 0 0)`
      el.style.visibility = seen > 0 && t < i + 1 ? 'visible' : 'hidden'
    })
  }
}

/** Six steps push up out of the floor. The rider takes them, then rides up the last wall. */
function climb(root: HTMLElement) {
  const steps = [...root.querySelectorAll<HTMLElement>('[data-u="stair"]')].map((el, i) => ({ el, h: stairs[i], g: 0, v: 0 }))
  const rider = root.querySelector<HTMLElement>('[data-u="rider"]')!
  const cw = W / 6
  const rw = 172.8
  const rh = 160
  let r = -1
  return (dt: number, y: number) => {
    const { top } = layout.stairs
    if (y < top - H || y > top + CLIMB + H) return
    const t = y < top ? (y - top) / H : span(y, top, top + CLIMB) * 7.1
    r = damp(r, t - 0.75, 9, dt)
    steps.forEach((s, i) => {
      s.v = (s.v + (smooth(span(t, i - 0.35, i + 0.3)) - s.g) * 170 * dt) * Math.exp(-15 * dt)
      s.g += s.v * dt
      s.el.style.transform = `translate3d(0,${((1 - s.g) * s.h).toFixed(1)}px,0)`
    })
    // the rider's centre when standing on step k
    const at = (k: number): [number, number] =>
      k < 0 ? [-rw * 0.8, H - steps[0].h - rh * 0.485] : [cw * (k + 0.5), H - steps[k].h * steps[k].g - rh * 0.485]
    const k = clamp(Math.floor(r), -1, 4)
    const f = clamp(r - k)
    const wall = k === 4
    const u = smooth(wall ? span(f, 0.15, 0.62) : span(f, 0.4, 1))
    const [x0, y0] = at(k)
    let x: number, yy: number, tilt: number
    if (wall) {
      x = lerp(x0, cw * 5 - rh * 0.485, u)
      yy = lerp(y0 - u * (rw - rh) * 0.5 - Math.sin(u * Math.PI) * rw * 0.14, -rw * 0.75, smooth(span(f, 0.48, 1)))
      tilt = -88 * u
    } else {
      const [x1, y1] = at(k + 1)
      const hop = Math.sin(u * Math.PI)
      x = lerp(x0, x1, u)
      yy = lerp(y0, y1, smooth(span(f, 0.4, 0.92))) - hop * H * 0.05
      tilt = k < 0 ? 0 : -hop * 20 + Math.sin(clamp(f / 0.3) * Math.PI) * 4
    }
    rider.style.transform = `translate3d(${(x - rw / 2).toFixed(1)}px,${(yy - rh / 2).toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg) scaleX(-1)`
  }
}

export function createScreen(root: HTMLElement) {
  const top = hero(root)
  const story = wipes(root, 'chapter', 'chapters', STEP)
  const dive = wipes(root, 'before', 'before', 700)
  const steps = climb(root)
  return {
    arm: top.arm,
    release: top.release,
    frame(dt: number, y: number, pointer: Pointer) {
      top.frame(dt, y, pointer)
      story(y)
      steps(dt, y)
      dive(y)
    },
  }
}
