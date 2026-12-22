/**
 * Shared state between the DOM and the flock. Plain mutable objects, read once
 * per frame by the scene, so nothing here ever triggers a React render.
 */
import type { FormName } from './paths'

export interface Spot {
  el: HTMLElement
  form: FormName
  /** contain: keep the sign's proportions. fill: stretch to the box (name, wires). */
  fit: 'contain' | 'fill'
  /** beats every other spot, wherever it is on screen (the finder) */
  first?: boolean
  /** bump to have this spot alone measured again */
  rev?: number
}

export const flock = {
  spots: new Set<Spot>(),
  /** pointer in client px; `on` drops to 0 when it leaves the window */
  pointer: { x: -9999, y: -9999, on: 0 },
  /** the three rules, 0..1, driven by the sliders on the homepage */
  rules: { separation: 0.5, alignment: 0.5, cohesion: 0.5 },
  /** one-shot startle in client px, decays on its own */
  scare: { x: 0, y: 0, radius: 0, power: 0 },
  /** bumped when measured forms (name, wires) have to be sampled again */
  version: 0,
}

/** Make every bird near a point take off. */
export function startle(x: number, y: number, radius = 260, power = 1) {
  flock.scare = { x, y, radius, power }
}

/* ── Who is on the page ──────────────────────────────────────────────────
   Pages without a spot (blog, docs) never load or run the scene at all. */
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())

export function addSpot(s: Spot) {
  flock.spots.add(s)
  tell()
  return () => {
    flock.spots.delete(s)
    tell()
  }
}
/** Something inside a spot moved: measure that one again, leave the rest alone. */
export function remeasure(inside: Element) {
  for (const s of flock.spots) if (s.el.contains(inside)) s.rev = (s.rev ?? 0) + 1
}
export const subscribeSpots = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const hasSpots = () => flock.spots.size > 0

/* Another WebGL scene is on screen (the Signal Pit): the flock lands and waits. */
let quiet = false
export function hush(on: boolean) {
  if (quiet === on) return
  quiet = on
  tell()
}
export const isQuiet = () => quiet && ![...flock.spots].some((s) => s.first)
