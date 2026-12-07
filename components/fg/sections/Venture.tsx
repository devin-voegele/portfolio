'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { CometCard } from '@/components/fg/ui/comet-card'

const builds = [
  {
    title: 'The story site',
    tag: 'swappd.ch · live',
    body: 'One scrolling story in raw WebGL: polished-chrome lettering, a liquid cursor reveal over the hero photo and particles that become each chapter. About 68 KB of gzipped JavaScript.',
  },
  {
    title: 'The app',
    tag: 'In development',
    body: 'Matching, messages and partnerships for athletes, brands and the team, in English and German. A working prototype on sample data while sign-in and the database are wired up.',
  },
]

const rules = [
  'Fit is scored first, reach last',
  'Contact details stay private until both sides say yes',
  'No brand sees an under-18 athlete before guardian consent',
]

/**
 * The company I co-founded, featured on its own between About and the rest of
 * the work: what it is, my role, and the two things I build for it.
 */
export function Venture() {
  return (
    <section id="swappd" className="relative py-20 md:py-28 px-6 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-black via-zinc-950 to-black pointer-events-none" />

      <div className="relative max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        >
          <p className="text-xs uppercase tracking-[0.3em] text-zinc-400 mb-3 font-sans">Co-founder · Now building</p>
          <h2 className="text-5xl md:text-7xl font-display text-white mb-6 leading-none tracking-tight">SWAPPD</h2>
          <p className="text-zinc-300 text-base md:text-lg leading-relaxed font-sans max-w-lg">
            Sponsorship for athletes and brands, built on fit rather than follower counts. Founded in Switzerland in
            late summer 2026. I co-founded it, and I design and build its whole digital experience.
          </p>

          <ul className="mt-8 flex flex-col gap-3">
            {rules.map((r, i) => (
              <motion.li
                key={r}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.15 * i }}
                className="flex items-start gap-3"
              >
                <span className="mt-2 w-1 h-1 rounded-full bg-violet-400 shrink-0" aria-hidden />
                <span className="text-zinc-400 text-sm font-sans leading-relaxed">{r}</span>
              </motion.li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col sm:flex-row gap-3 sm:gap-4">
            <a
              href="https://swappd.ch"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-white hover:bg-zinc-100 text-black text-xs uppercase tracking-widest font-sans rounded-full transition-all duration-300 hover:shadow-[0_0_28px_rgba(255,255,255,0.2)]"
            >
              Visit swappd.ch <ArrowUpRight className="w-3.5 h-3.5" aria-hidden />
            </a>
            <Link
              href="/work/swappd"
              className="inline-flex items-center justify-center px-8 py-3 border border-zinc-700 hover:border-zinc-400 text-zinc-400 hover:text-white text-xs uppercase tracking-widest font-sans rounded-full transition-all duration-300"
            >
              Read the case study
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: 'easeOut', delay: 0.15 }}
          className="flex flex-col gap-4"
        >
          <CometCard rotateDepth={8} translateDepth={8}>
            <a
              href="https://swappd.ch"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="SWAPPD — visit swappd.ch"
              className="block overflow-hidden rounded-2xl border border-zinc-800 bg-[#0b0b0b]"
            >
              <Image
                src="/work/swappd.png"
                alt="SWAPPD in polished chrome lettering, with the line “The place where everything begins.”"
                width={1200}
                height={630}
                sizes="(min-width: 1024px) 34rem, 100vw"
                className="w-full h-auto"
              />
            </a>
          </CometCard>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {builds.map((b) => (
              <div key={b.title} className="rounded-2xl bg-[#141414] border border-zinc-900 p-5">
                <p className="text-[10px] uppercase tracking-widest text-violet-300 font-sans mb-2">{b.tag}</p>
                <p className="font-sans text-sm font-bold text-white mb-2">{b.title}</p>
                <p className="font-sans text-xs text-zinc-500 leading-relaxed">{b.body}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
