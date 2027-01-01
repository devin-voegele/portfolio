import type { FormName } from '@/components/flock/paths'

/** The work, in the order it appears on the homepage and in "next project" links. */
export interface Project {
  slug: string
  title: string
  desc: string
  stack: string[]
  year: string
  role: string
  /** what the flock draws for it */
  form: FormName
  /** one line on what that drawing is */
  sign: string
  href?: string
  live?: string
}

export const projects: Project[] = [
  {
    slug: 'uncappd',
    title: 'UNCAPPD',
    desc: 'Sponsorship for athletes and brands, built on fit rather than follower counts. I co-founded it and build the story site and the app.',
    stack: ['WebGL2', 'GSAP', 'Next.js'],
    year: '2026',
    role: 'Co-founder, digital experience',
    form: 'uncappd',
    sign: 'Two crowds trading places on one loop.',
    href: '/work/uncappd',
    live: 'https://uncappd.ch',
  },
  {
    slug: 'metafix',
    title: 'Metafix',
    desc: 'Audits a live Next.js site for technical SEO problems, then opens a pull request with the fixes.',
    stack: ['Next.js', 'TypeScript', 'ts-morph'],
    year: '2026',
    role: 'Design and development',
    form: 'metafix',
    sign: 'A branch leaves, gets fixed, merges back.',
    href: '/work/metafix',
    live: 'https://www.metafix.dev',
  },
  {
    slug: 'floor13',
    title: 'Floor 13',
    desc: 'My small web design studio. Its website is a lift: you ride it by scrolling, and every floor is a different 3D world.',
    stack: ['three.js', 'Blender', 'TypeScript'],
    year: '2027',
    role: 'Founder, design and development',
    form: 'floor13',
    sign: 'The lift to a floor most buildings skip.',
    href: '/work/floor13',
    live: 'https://floor13.studio',
  },
  {
    slug: 'formulagod',
    title: 'FormulaGod',
    desc: 'A media and marketing platform for motorsport: content, branding and reach for the racing world.',
    stack: ['Next.js', 'Framer Motion', 'Tailwind'],
    year: '2024',
    role: 'Design and development',
    form: 'formulagod',
    sign: 'A circuit that only exists here.',
    href: '/work/formulagod',
  },
  {
    slug: 'getmoneymap',
    title: 'GetMoneyMap',
    desc: 'Personal finance you can see: where money comes in, where it goes, and the budget in between.',
    stack: ['Next.js', 'TypeScript', 'Tailwind'],
    year: '2025',
    role: 'Design and development',
    form: 'getmoneymap',
    sign: 'One income, splitting into where it goes.',
    href: '/work/getmoneymap',
  },
  {
    slug: 'classified',
    title: 'Classified',
    desc: 'Under wraps. Not released yet, so this is all there is to say.',
    stack: ['TypeScript', 'Cloud', 'Docker'],
    year: '2025',
    role: 'Development',
    form: 'classified',
    sign: 'Redacted.',
  },
]

export const EMAIL = 'devin.voegele@microsun.ch'

/** My web design studio: linked from the contact section, the footer, the SEO pages and the finder. */
export const STUDIO = 'https://floor13.studio/'
