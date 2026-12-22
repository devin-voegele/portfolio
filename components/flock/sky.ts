/** One flat sky per chapter. Must match the --sky values in globals.css. */
export const SKIES = {
  night: '#0b0912',
  plum: '#170c33',
  petrol: '#06211e',
  violet: '#7043ec',
} as const

export type SkyName = keyof typeof SKIES
