/**
 * What moves on the screen of the laptop and the phone. The hero and the six steps are
 * the real thing, rebuilt from the layers and the motion of the new uncappd.ch; the
 * sections between them are pictures of the page that simply scroll. Everything is laid
 * out for one window size (see `sites.ts`), the model does the scaling.
 */
import { gsap } from '@/lib/gsap'
import { Ceiling } from './ceiling'
import { SKYLINE, Word } from './letters'
import { clamp, damp, lerp, quiet, smooth, span } from './maths'
import { parts, type Part, type Site } from './sites'

export interface Pointer { x: number; y: number; on: boolean }

/** Where in the hero the ceiling is down, gives way, and where the letters close into a wall. */
const DOWN = 0.21
const SNAP = 0.4
const WALL = [0.66, 0.94]
const FLIGHT = 1.7
const FIRST = 0.2

/**
 * The wordmark stands on the ridge. On scroll a ceiling comes down on it, presses it flat,
 * cracks and bursts: the letters shoot out of the top of the screen. Runs backwards too.
 */
function hero(root: HTMLElement, { W, H, layout, hero: { pad, bold, ridge: floor, tops, skier: jumper, line: claim, low: share } }: Site) {
  const $ = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-u="${n}"]`)!
  const [stage, dim, ridge, skier, line, foot, nav] = ['stage', 'dim', 'ridge', 'skier', 'line', 'foot', 'nav'].map((n) => $(n))
  const glass = $<HTMLCanvasElement>('ceiling')
  const w = W - pad * 2
  const lw = w / 7
  const word = new Word($<HTMLCanvasElement>('word'), 'UNCAPPD', Array(7).fill(0.5), w, H, pad)
  word.bleed = pad + 4
  word.bold = bold

  // each letter stands on the ridge below it, and they climb from left to right
  const rl = floor.left - pad
  const mids: number[] = []
  const base: number[] = []
  const slots = word.slots()
  const rest = slots.map(({ x, w: lw }, i) => {
    const s = Array.from({ length: 9 }, (_, k) => SKYLINE[clamp(Math.round(((x + (lw * k) / 8 - rl) / floor.w) * (SKYLINE.length - 1)), 0, SKYLINE.length - 1)])
    const low = Math.max(...s) * 0.6 + (s.reduce((a, b) => a + b, 0) / s.length) * 0.4
    base[i] = floor.bottom + floor.h * (1 - low) - 6
    mids[i] = x + lw / 2
    return (H - base[i] - lerp(tops[0], tops[1], Math.pow(i / 6, 0.94))) / H
  })
  word.h = [...rest]
  word.base = [...base]

  /** the intro: the line's height on screen, whether it still holds, its bend, and the skier's jump */
  const st = { y: 0, hold: false, free: true, jump: 1, bend: 0, order: 7 }
  const flat = (i: number, y: number) => Math.max(0.012, (H - base[i] - y) / H)
  let tl: gsap.core.Timeline | null = null
  let lastP = -1
  let dirty = true
  let live = true
  let time = 0

  /** the ceiling: its lower edge, whether it has burst, how far the pieces have flown, seconds since */
  let slab: Ceiling | null = null
  let sharp = 1
  let sy = -99
  let burst = false
  let flown = 0
  let since = 9
  let first = true
  let drawn = ''
  // slow motion after the burst, then gravity: at the end every piece has fallen out of the picture
  const fall = (f: number, end: number) => {
    const k = Math.min(1, f / 0.965)
    return k * FLIGHT + Math.max(0, end - FLIGHT) * k ** 3
  }

  return {
    /** device pixels per layout pixel, so the letters are as sharp as the screen shows them */
    scale(k: number) {
      sharp = k
      word.scale(k)
      dirty = true
    },
    /** Prepares the ceiling in small steps, long before somebody scrolls into it. */
    async build(gone: () => boolean) {
      try {
        const made = new Ceiling(glass, W < 700)
        do await new Promise((r) => setTimeout(r, 80)) // the driver compiles on its own
        while (!made.compiled() && !gone())
        await quiet()
        if (gone()) return made.dispose()
        made.link()
        await quiet()
        await made.shape(W, H, slots.map((q) => pad + q.x + q.w / 2), [pad, ...slots.map((q) => pad + q.x + q.w + w * 0.0067)], Math.min(1.5, sharp), () => quiet(300))
        await quiet()
        if (gone()) return made.dispose()
        made.warm()
        slab = made
      } catch (e) {
        console.warn('The hero stays without its ceiling.', e)
      }
    },
    dispose() {
      tl?.kill()
      slab?.dispose()
    },
    /** pressed flat under the line, waiting */
    arm() {
      tl?.kill()
      Object.assign(st, { y: H * 0.665, hold: true, free: false, jump: 0, bend: 2, order: 0 })
      word.h = rest.map((_, i) => flat(i, st.y))
      word.v.fill(0)
      word.stiff = 150
      word.drag = 9.5
      word.cap = st
      dirty = first = true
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
        .add(() => void (word.cap = null), 1.12)
        .add(() => void (st.free = true), 1.9)
    },
    frame(dt: number, scroll: number, pointer: Pointer) {
      const p = clamp(scroll / (layout.hero.h - H))
      if (p === 1 && lastP === 1 && !dirty && !live) return slab?.wipe() // the wall is closed and still
      time += dt

      // it comes down, the letters push it back up a little, and it trembles until it gives way
      const low = H * share
      const press = smooth(span(p, DOWN, SNAP))
      const was = burst
      burst = p > (burst ? SNAP - 0.03 : SNAP)
      if (burst !== was) since = burst ? 0 : 9
      since += dt
      const want = lerp(-H * 0.02, low, smooth(span(p, 0.012, DOWN))) - press * H * 0.05
      const far = burst ? FIRST + (1 - FIRST) * Math.pow(span(p, SNAP, 0.95), 1.15) : 0
      sy = first ? want : damp(sy, want, 16, dt)
      flown = first ? far : damp(flown, far, burst ? 7 : 11, dt)
      if (flown < 0.0015) flown = 0
      first = false
      const shake = flown === 0 && !burst && p > DOWN ? press * press * 2.6 : 0
      const y = sy + (shake ? (Math.sin(time * 61) + Math.sin(time * 97 + 2)) * 0.5 * shake : 0)
      const down = !!slab && sy > 1 && p > 0.004

      const grow = smooth(span(p, SNAP, WALL[1])) * 1.1
      const sink = smooth(span(p, 0.52, 0.84))
      const on = pointer.on && p < 0.02
      word.goal = rest.map((h, i) => {
        if (st.hold || i >= Math.ceil(st.order)) return flat(i, st.y)
        if (burst) return since < Math.abs(i - 3) * 0.05 ? flat(i, y) : Math.max(h, 1.14 - base[i] / H) + grow + 0.04 * i
        if (down) return Math.min(h, flat(i, y))
        const bump = on ? Math.exp(-(((mids[i] - pointer.x + pad) / (lw * 1.05)) ** 2)) * 0.2 * span(pointer.y, H * 0.05, H * 0.45) : 0
        return h + bump
      })
      if (st.hold) word.h = [...word.goal]
      if (st.free) {
        word.stiff = burst ? 210 : 120
        word.drag = burst ? 11 : 12
      }
      const fill = smooth(span(p, WALL[0], WALL[1]))
      const filled = fill !== word.fill
      word.fill = fill
      word.base = base.map((b) => lerp(b, -30 - fill * lw, sink))
      live = word.step(dt)
      // nothing passes through a closed ceiling
      if (down && !burst)
        word.h.forEach((h, i) => {
          const top = flat(i, y)
          if (h <= top) return
          word.h[i] = top
          word.v[i] = Math.min(0, word.v[i])
        })
      const key = down ? `${y.toFixed(2)} ${press.toFixed(4)} ${flown.toFixed(4)}` : ''
      const moved = key !== drawn
      drawn = key
      if (live || dirty || filled || moved || p !== lastP) word.draw()
      if (slab && down && flown < 0.975) {
        if (moved) slab.draw({ y, crack: press, t: fall(flown, slab.end) })
      } else slab?.wipe()
      const jolt = burst && since < 0.5 ? Math.pow(1 - since / 0.5, 2) * Math.min(14, H * 0.014) : 0
      stage.style.transform = jolt ? `translate3d(${(Math.sin(since * 74) * jolt).toFixed(1)}px,${(Math.cos(since * 91) * jolt).toFixed(1)}px,0)` : ''

      if (dirty || p !== lastP || moved) {
        // the skier is pushed down with the letters, comes up through the hole in front of the
        // pieces, and is gone with the next scroll
        const j = st.jump
        const [top, sk] = jumper
        const free = burst || flown ? smooth(Math.min(1, flown / FIRST)) : 0
        const push = Math.max(0, low - H * 0.05 - top - sk * 0.06)
        const at = free ? push * (1 - free) : down ? Math.max(0, y - top - sk * 0.06) : 0
        const up = burst ? smooth(span(p, SNAP + 0.05, 0.8)) : 0
        const duck = 1 - Math.min(0.2, at / (H * 1.6))
        const big = lerp(0.55, 1, j) * (1 + free * 0.18 + up * 0.3)
        skier.style.zIndex = free > 0.35 ? '2' : ''
        skier.style.transform = `translate3d(${lerp(-w * 0.24, 0, j) + free * w * 0.04 + up * w * 0.2}px,${lerp(H * 0.42, 0, j) - Math.sin(j * Math.PI) * H * 0.1 + at + free * H * 0.05 - up * H * 1.25}px,0) rotate(${lerp(-46, 0, j) + free * 16 + up * 58 - Math.min(9, at * 0.03)}deg) scale(${big.toFixed(3)}, ${(big * duck).toFixed(3)})`
        skier.style.opacity = String(span(j, 0, 0.06))
        ridge.style.transform = `translate3d(0,${sink * 105}%,0)`
        foot.style.transform = `translate3d(0,${sink * H * 0.5}px,0)`
        nav.style.transform = `translate3d(0,${-smooth(span(p, 0.02, 0.08)) * 80}px,0)`
        dim.style.opacity = down ? (0.46 * smooth(span(sy, 0, low)) * (1 - Math.min(1, flown / FIRST))).toFixed(3) : '0'
        // the claim is pressed flat with everything else, and is gone once the ceiling has burst
        const [lt, lh] = claim
        const edge = down ? y : 0
        line.style.transform = `translate3d(0,${Math.max(0, edge - lt - lh).toFixed(1)}px,0) scaleY(${clamp((lt + lh - edge) / lh, 0.03, 1).toFixed(3)})`
        line.style.opacity = burst || flown ? '0' : String(1 - span(edge, lt + lh, lt + lh * 1.6))
      }
      lastP = p
      dirty = false
    },
  }
}

/** Pictures on top of each other: the next one rises over the last. */
function wipes(root: HTMLElement, name: string, top: number, step: number) {
  const pics = [...root.querySelectorAll<HTMLElement>(`[data-u="${name}"]`)]
  let last = -1
  return (y: number) => {
    const t = clamp((y - top) / step, 0, pics.length - 1)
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
function climb(root: HTMLElement, { W, H, climb: way, layout, stairs }: Site) {
  const $ = (n: string) => root.querySelector<HTMLElement>(`[data-u="${n}"]`)
  const steps = [...root.querySelectorAll<HTMLElement>('[data-u="stair"]')].map((el, i) => ({ el, h: stairs.h[i], g: 0, v: 0 }))
  const rider = $('rider')!
  const row = $('row') // only where the steps are wider than the screen: the camera follows him
  const head = $('head')
  const cw = stairs.w
  const [rw, rh] = stairs.rider
  let r = -1
  return (dt: number, y: number) => {
    const { top } = layout.stairs
    if (y < top - H || y > top + way + H) return
    const t = y < top ? (y - top) / H : span(y, top, top + way) * 6.2
    r = damp(r, t - 0.75, 9, dt)
    steps.forEach((s, i) => {
      // the steps are there before he is, only the last one waits
      const goal = smooth(i === 5 ? span(t, 4, 4.65) : span(t, i - 1.75, i - 1.1))
      s.v = (s.v + (goal - s.g) * 170 * dt) * Math.exp(-15 * dt)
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
      const jump = Math.sin(u * Math.PI)
      x = lerp(x0, x1, u)
      yy = lerp(y0, y1, smooth(span(f, 0.4, 0.92))) - jump * H * stairs.hop
      tilt = k < 0 ? 0 : -jump * 20 + Math.sin(clamp(f / 0.3) * Math.PI) * 4
    }
    let cam = 0
    if (row && head) {
      cam = clamp(lerp(clamp(k, 0, 5), k + 1, u) * cw - W * 0.14, 0, cw * 6 - W)
      row.style.transform = `translate3d(${-cam.toFixed(1)}px,0,0)`
      // the last step pushes the heading out before he goes up
      head.style.transform = `translate3d(${wall ? (-smooth(span(f, 0, 0.5)) * W).toFixed(1) : 0}px,0,0)`
    }
    rider.style.transform = `translate3d(${(x - cam - rw / 2).toFixed(1)}px,${(yy - rh / 2).toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg) scaleX(-1)`
  }
}

export function createScreen(root: HTMLElement, site: Site) {
  const { H, layout } = site
  const top = hero(root, site)
  const story = wipes(root, 'chapter', layout.chapters.top, site.step)
  const dive = wipes(root, 'before', layout.before.top, site.dive)
  const steps = climb(root, site)
  // what is out of sight is out of the browser's way: every layer it keeps costs time on each frame
  const rooms = parts.map((p: Part) => ({ ...layout[p], el: root.querySelector<HTMLElement>(`[data-part="${p}"]`)!, on: true }))
  return {
    scale: top.scale,
    build: top.build,
    dispose: top.dispose,
    arm: top.arm,
    release: top.release,
    frame(dt: number, y: number, pointer: Pointer) {
      for (const r of rooms) {
        const on = r.top < y + H * 2 && r.top + r.h > y - H
        if (on !== r.on) r.el.style.display = (r.on = on) ? '' : 'none'
      }
      top.frame(dt, y, pointer)
      story(y)
      steps(dt, y)
      dive(y)
    },
  }
}
