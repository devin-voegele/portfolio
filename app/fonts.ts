import { Anybody } from 'next/font/google'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'

export const geistSans = GeistSans // .variable === --font-geist-sans
export const geistMono = GeistMono // .variable === --font-geist-mono

// Display face. The width axis (50-150) is the point: headlines fold and
// spread like wings, and phones get the narrow cut so the name stays tall.
export const display = Anybody({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-display-src',
  display: 'swap',
})
