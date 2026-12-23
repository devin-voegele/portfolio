/**
 * Two layouts of the new uncappd.ch: 1440 x 900 on the laptop, and its own mobile
 * version on the phone. All numbers are read off the real page at that size.
 */
const sky = '#8fcbee'
const red = '#d52b16'
const paper = '#f4f6f5'
const night = '#0f1a33'
const ink = '#0f1316'
const dusk = '#3c5a78'

export const parts = ['hero', 'intro', 'chapters', 'sides', 'stairs', 'score', 'before', 'join'] as const
export type Part = (typeof parts)[number]
export const chapters = ['alarm', 'matterhorn', 'worlds', 'link', 'harpy'] as const

interface Spec {
  /** the window the page is laid out for */
  W: number
  H: number
  /** scroll per chapter, for all six steps, and for the dive at the end */
  step: number
  climb: number
  dive: number
  heights: Record<Part, number>
  /** how far the biker's head reaches up into the chapter above, if he is part of the picture */
  over: number
  hero: {
    /** page margin of the wordmark, and the weight of its letters */
    pad: number
    bold: number
    /** the whole ridge, even where it is cut off by the screen */
    ridge: { left: number; w: number; h: number; bottom: number }
    /** where the first and the last letter end, from the top */
    tops: [number, number]
    /** top and height of the skier and of the claim */
    skier: [number, number]
    line: [number, number]
    /** how far down the ceiling comes, share of the height */
    low: number
  }
  stairs: { w: number; h: number[]; rider: [number, number]; hop: number }
  /** where on the screen a colour counts as arrived, 0 top, 1 bottom */
  line: number
  /** [part, extra scroll, colour] */
  tones: [Part, number, string][]
}

function site(spec: Spec) {
  const layout = {} as Record<Part, { top: number; h: number }>
  let end = 0
  for (const k of parts) {
    const top = k === 'sides' ? end - spec.over : end
    layout[k] = { top, h: spec.heights[k] }
    end = top + spec.heights[k]
  }
  const tones = spec.tones.map(([p, extra, c]): [number, string] => [layout[p].top + extra - spec.H * spec.line, c])
  return {
    ...spec,
    layout,
    end,
    /** The colour the screen shows at this scroll position. */
    toneAt(y: number) {
      let c = sky
      for (const [from, colour] of tones) if (y >= from) c = colour
      return c
    },
  }
}
export type Site = ReturnType<typeof site>

export const desktop = site({
  W: 1440,
  H: 900,
  step: 540,
  climb: 1485,
  dive: 620,
  heights: { hero: 2565, intro: 1646, chapters: 900 + 540 * 4 + 160, sides: 2339, stairs: 900 + 1485, score: 2215, before: 900 + 620, join: 2018 },
  over: 150,
  hero: { pad: 49, bold: 0.335, ridge: { left: -28.8, w: 1497.6, h: 394, bottom: -115.2 }, tops: [450, 74], skier: [90, 304.5], line: [117, 139], low: 0.6 },
  stairs: { w: 240, h: [306, 369, 432, 477, 558, 900], rider: [172.8, 160], hop: 0.05 },
  line: 0.55,
  tones: [
    // the ceiling darkens the room, then it bursts
    ['hero', 495 + 120, dusk], ['hero', 495 + 666, sky], ['hero', 495 + 1180, red],
    ['chapters', 0, night], ['chapters', 540, red], ['chapters', 1080, night], ['chapters', 1620, paper], ['chapters', 2160, sky],
    ['sides', 261, red], ['sides', 1250, sky], ['stairs', 0, paper], ['score', 0, night], ['score', 1169, red], ['before', 0, paper], ['join', 0, red], ['join', 1148, ink],
  ],
})

/** On the phone the first 50 px of the screen belong to the status bar. */
export const STATUS = 50
export const mobile = site({
  W: 390,
  H: 794,
  step: 400,
  climb: 1588,
  dive: 560,
  heights: { hero: 2184, intro: 1283, chapters: 794 + 400 * 4 + 140, sides: 2535, stairs: 794 + 1588, score: 2151, before: 794 + 560, join: 1985 },
  over: 0,
  hero: { pad: 11.2, bold: 0.385, ridge: { left: -163.6, w: 889.3, h: 234, bottom: 32 }, tops: [500, 203], skier: [214.4, 217.5], line: [83.2, 97.9], low: 0.66 },
  stairs: { w: 281, h: [294, 310, 318, 326, 334, 826], rider: [105.3, 97.5], hop: 0.03 },
  line: 0,
  tones: [
    ['hero', 50, ink], ['hero', 560, sky], ['hero', 1000, red],
    // the chapters are drawn in lines, so their colour is what those add up to
    ['chapters', 0, '#303a4f'], ['chapters', 370, '#da4937'], ['chapters', 770, '#21344e'], ['chapters', 1170, '#d2d4d4'], ['chapters', 1570, '#7db2d0'],
    ['sides', 0, red], ['sides', 810, paper], ['sides', 1558, sky], ['sides', 2209, ink], ['stairs', 0, paper], ['score', 0, night], ['score', 1219, red],
    ['before', 0, paper], ['join', 0, red], ['join', 1068, ink],
  ],
})
