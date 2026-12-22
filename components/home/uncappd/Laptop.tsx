'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { gsap } from '@/lib/gsap'
import { usePerfMode } from '@/components/providers/PerfProvider'
import { chapters, createScreen, H, layout, stairs, toneAt, W } from './screen'

const DIR = '/work/uncappd'
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))

/** The page on the laptop. `rest` is everything below the hero, loaded once somebody scrolls. */
function Page({ rest, small }: { rest: boolean; small: boolean }) {
  const pic = (name: string) => `${DIR}/${name}${small ? '-800' : ''}.webp`
  const strip = (name: 'intro' | 'sides' | 'score' | 'join', ground: string) => (
    <div className="absolute inset-x-0" style={{ top: layout[name].top, height: layout[name].h, background: name === 'sides' ? undefined : ground }}>
      {rest && <img src={pic(name)} alt="" className="h-full w-full" />}
    </div>
  )
  const pinned = (part: 'chapters' | 'before', u: string, names: readonly string[], ground: string) => (
    <div className="absolute inset-x-0" style={{ top: layout[part].top, height: layout[part].h, background: ground }}>
      <div className="sticky top-0 overflow-hidden" style={{ height: H }}>
        {names.map((n) => <img key={n} data-u={u} src={rest ? pic(n) : undefined} alt="" className="absolute inset-0 h-full w-full" />)}
      </div>
    </div>
  )
  const cut = (x: number, y: number) => ({ backgroundImage: rest ? `url(${pic('stairs')})` : undefined, backgroundSize: `${W}px ${H}px`, backgroundPosition: `${-x}px ${-y}px` })
  return (
    <div aria-hidden className="pointer-events-none relative select-none [&_img]:max-w-none" style={{ width: W, height: layout.join.top + layout.join.h }}>
      <div className="absolute inset-x-0 top-0" style={{ height: layout.hero.h }}>
        <div className="sticky top-0 overflow-hidden bg-[#8fcbee]" style={{ height: H }}>
          <div data-u="word" className="absolute inset-x-[49px] inset-y-0 fill-[#d52b16] [&_svg]:max-w-none" />
          <svg data-u="cap" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full fill-none stroke-[#0f1316] opacity-0 [stroke-width:5]"><path /></svg>
          <img data-u="ridge" src={`${DIR}/hero-ridge.webp`} alt="" className="absolute" style={{ left: -28.8, top: 621.1, width: 1497.6, height: 394.1 }} />
          <img data-u="skier" src={`${DIR}/hero-skier.webp`} alt="" className="absolute" style={{ left: 576, top: 90, width: 360, height: 304.2 }} />
          <img data-u="line" src={`${DIR}/hero-line.webp`} alt="" className="absolute" style={{ left: 49.5, top: 118.5, width: 494 }} />
          <img data-u="foot" src={`${DIR}/hero-foot.webp`} alt="" className="absolute" style={{ left: 49, top: 830, width: 1342 }} />
          <img data-u="nav" src={`${DIR}/hero-nav.webp`} alt="" className="absolute" style={{ left: 50, top: 14, width: 1341 }} />
        </div>
      </div>
      {strip('intro', '#d52b16')}
      {pinned('chapters', 'chapter', chapters, '#0f1a33')}
      {strip('sides', '#8fcbee')}
      <div className="absolute inset-x-0 bg-[#f4f6f5]" style={{ top: layout.stairs.top, height: layout.stairs.h }}>
        <div className="sticky top-0 overflow-hidden" style={{ height: H }}>
          <div className="absolute left-0 top-0 h-[440px] w-[960px]" style={cut(0, 0)} />
          {stairs.map((h, i) => (
            <div key={i} data-u="stair" className="absolute bottom-0 translate-y-full" style={{ left: (W / 6) * i, width: W / 6, height: h, ...cut((W / 6) * i, H - h) }} />
          ))}
          <img data-u="rider" src={rest ? `${DIR}/rider.webp` : undefined} alt="" className="absolute left-0 top-0" style={{ width: 172.8, height: 160, transform: 'translate(-300px, 0)' }} />
        </div>
      </div>
      {strip('score', '#0f1a33')}
      {pinned('before', 'before', ['before-1', 'before-2'], '#f4f6f5')}
      {strip('join', '#0f1316')}
    </div>
  )
}

/**
 * The new UNCAPPD site, open on a laptop. The lid follows the page scroll; once it is
 * open the site plays its own intro. Click the screen and it turns to face you, and the
 * wheel (or your finger, or the arrow keys) scrolls the site instead of the page. It
 * never takes the scroll by itself. Without WebGL or with reduced motion: a picture.
 */
export function Laptop({ className }: { className?: string }) {
  const tier = usePerfMode()
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const glass = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const shine = useRef<HTMLDivElement>(null)
  const dim = useRef<HTMLDivElement>(null)
  const tag = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [ready, setReady] = useState(false)
  const [rest, setRest] = useState(false)
  const [held, setHeld] = useState(false)
  const [small, setSmall] = useState(false)
  const [touch, setTouch] = useState(false)
  const hold = useRef(false)

  useEffect(() => {
    if (tier === 'off' || !stage.current) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      if (!document.createElement('canvas').getContext('webgl2')) return
      setSmall(window.matchMedia('(max-width: 767px)').matches)
      setTouch(window.matchMedia('(pointer: coarse)').matches)
      setNear(true)
    }, { rootMargin: '900px 0px' })
    io.observe(stage.current)
    return () => io.disconnect()
  }, [tier])

  useEffect(() => {
    if (!near || tier === 'off') return
    let gone = false
    let stop = () => {}
    import('./model').then(async ({ createModel, Color }) => {
      const [el, cv, gl, sc] = [stage.current, canvas.current, glass.current, page.current]
      if (gone || !el || !cv || !gl || !sc) return
      const model = await createModel(cv, window.innerWidth < 768 ? 1.75 : tier === 'full' ? 2 : 1.5)
      if (gone) return model.dispose()
      stop = model.dispose
      await model.warm()
      if (gone) return
      const screen = createScreen(sc)
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches

      const pose = { lid: 0, yaw: -0.5, pitch: 0, near: 0 }
      const tone = new Color('#8fcbee')
      const goal = new Color()
      const pointer = { x: 0, y: 0, on: false }
      const tilt = { x: 0, y: 0 }
      let armed = false
      let mine = false // somebody took the laptop: the page no longer scrolls it
      let more = false
      let drawn = ''
      let box = { top: 0, h: 1 }
      const measure = () => {
        const r = el.getBoundingClientRect()
        box = { top: r.top + window.scrollY, h: r.height }
        model.resize(r.width, r.height)
        drawn = ''
      }
      measure()
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      ro.observe(document.body) // something above changed its height

      const load = () => {
        if (!more) setRest(true)
        more = true
      }

      const tick = (_: number, ms: number) => {
        const dt = Math.min(0.04, ms / 1000)
        const vh = window.innerHeight
        const top = box.top - window.scrollY
        if (top > vh * 1.1 || top + box.h < -vh * 0.1) {
          if (hold.current) release()
          return
        }
        const mid = (top + box.h / 2) / vh
        // from the moment the base is on screen until the laptop stands in the middle
        const from = vh - box.h * 0.72
        const to = Math.min(from - vh * 0.26, (vh - box.h) / 2 + vh * 0.06)
        const open = clamp((from - top) / (from - to))
        const face = hold.current ? 1 : 0
        pose.lid = damp(pose.lid, face ? 1 : open * open * (3 - 2 * open), 9, dt)
        pose.yaw = damp(pose.yaw, face ? tilt.x * 0.05 : -0.5 + open * 0.3 + tilt.x * 0.16, face ? 6 : 5, dt)
        pose.pitch = damp(pose.pitch, tilt.y * (face ? 0.02 : 0.05), 5, dt)
        pose.near = damp(pose.near, face, 6, dt)

        // the site's own entrance, each time the lid comes up
        if (pose.lid < 0.4 && !armed && !mine) {
          armed = true
          sc.scrollTop = 0
          screen.arm()
        }
        if (pose.lid > 0.93 && armed) {
          armed = false
          screen.release()
        }
        // on its way out it scrolls a little by itself, to show that it can
        if (!mine && !armed) {
          const y = clamp((0.42 - mid) / 0.45) * 1250
          if (y > 1) load()
          const next = damp(sc.scrollTop, y, 8, dt)
          if (Math.abs(next - sc.scrollTop) > 0.5) sc.scrollTop = next
        }
        const y = sc.scrollTop
        if (y > 60) load()
        screen.frame(dt, y, pointer)

        goal.set(toneAt(y))
        const r0 = tone.r + tone.g + tone.b
        tone.lerp(goal, 1 - Math.exp(-5 * dt))
        const power = clamp((pose.lid - 0.3) / 0.6)
        const key = `${pose.lid.toFixed(4)}${pose.yaw.toFixed(4)}${pose.pitch.toFixed(4)}${pose.near.toFixed(3)}${r0.toFixed(3)}${power.toFixed(2)}`
        if (key === drawn) return
        drawn = key
        model.light(tone, power)
        const m = model.draw(pose)
        // transparent, not hidden: Tab has to find it while the lid is still down
        gl.style.opacity = m ? '1' : '0'
        gl.style.pointerEvents = m ? 'auto' : 'none'
        if (m) gl.style.transform = m
        if (dim.current) dim.current.style.opacity = String(1 - power)
        if (shine.current) shine.current.style.transform = `translate3d(${(-pose.yaw * 900 - 200).toFixed(1)}px,0,0)`
      }
      gsap.ticker.add(tick)

      const at = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        const nx = clamp((e.clientX - r.left) / r.width)
        const ny = clamp((e.clientY - r.top) / r.height)
        tilt.x = (nx - 0.5) * 2
        tilt.y = (ny - 0.5) * 2
        if (tag.current) tag.current.style.transform = `translate3d(${e.clientX - r.left + 16}px,${e.clientY - r.top + 18}px,0)`
      }
      const over = (e: PointerEvent) => {
        pointer.x = e.offsetX
        pointer.y = e.offsetY
        pointer.on = true
        if (fine) load()
      }
      const out = () => void (pointer.on = false)
      const leave = () => void (tilt.x = tilt.y = 0)
      const release = () => {
        hold.current = false
        setHeld(false)
        if (document.activeElement === sc) sc.blur()
      }
      const grab = () => {
        load()
        mine = true
        hold.current = true
        setHeld(true)
      }
      const outside = (e: PointerEvent) => {
        if (hold.current && !gl.contains(e.target as Node)) release()
      }
      const esc = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && hold.current) release()
      }
      if (fine) {
        el.addEventListener('pointermove', at, { passive: true })
        el.addEventListener('pointerleave', leave)
        sc.addEventListener('pointermove', over, { passive: true })
        sc.addEventListener('pointerleave', out)
      }
      const click = () => {
        sc.focus({ preventScroll: true })
        grab()
      }
      const focus = () => {
        if (sc.matches(':focus-visible')) el.scrollIntoView({ block: 'center', behavior: 'instant' })
        grab()
      }
      sc.addEventListener('click', click)
      sc.addEventListener('focus', focus)
      sc.addEventListener('blur', release)
      document.addEventListener('pointerdown', outside)
      document.addEventListener('keydown', esc)
      setReady(true)

      stop = () => {
        gsap.ticker.remove(tick)
        ro.disconnect()
        el.removeEventListener('pointermove', at)
        el.removeEventListener('pointerleave', leave)
        sc.removeEventListener('pointermove', over)
        sc.removeEventListener('pointerleave', out)
        sc.removeEventListener('click', click)
        sc.removeEventListener('focus', focus)
        sc.removeEventListener('blur', release)
        document.removeEventListener('pointerdown', outside)
        document.removeEventListener('keydown', esc)
        model.dispose()
      }
    }).catch((e) => console.warn('The laptop did not load, the picture stays.', e))
    return () => {
      gone = true
      stop()
    }
  }, [near, tier])

  return (
    <div className={className}>
      <div ref={stage} className="group/laptop relative -mx-gutter aspect-[1.42] md:mx-0">
        <div className={cn('absolute inset-[4%_4%_14%] transition-opacity duration-300', ready && 'opacity-0')}>
          <Image
            src="/work/uncappd-hero.webp"
            alt="The new UNCAPPD homepage: a skier in mid-air over a wordmark whose red letters climb like a mountain range, under the line “The place where everything begins.”"
            fill
            sizes="(min-width: 1024px) 70vw, 92vw"
            className="object-contain"
          />
        </div>
        {near && tier !== 'off' && (
          <>
            <canvas ref={canvas} aria-hidden className={cn('pointer-events-none absolute inset-0 h-full w-full', !ready && 'opacity-0')} />
            <div ref={glass} className="absolute left-0 top-0 origin-top-left pointer-events-none overflow-hidden rounded-[10px] bg-black opacity-0" style={{ width: W, height: H }}>
              <div
                ref={page}
                tabIndex={0}
                role="region"
                aria-label="The new UNCAPPD site on a laptop. Scroll it with the arrow keys, leave with Escape."
                data-lenis-prevent={held ? '' : undefined}
                className={cn('h-full w-full cursor-pointer outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', held ? 'cursor-default overflow-y-auto' : 'overflow-hidden')}
                style={{ overscrollBehavior: 'auto' }}
              >
                <Page rest={rest} small={small} />
              </div>
              <div ref={shine} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[900px] bg-[linear-gradient(105deg,transparent_38%,rgba(255,255,255,0.07)_38.4%,rgba(255,255,255,0.03)_66%,transparent_66.4%)]" />
              <div ref={dim} aria-hidden className="pointer-events-none absolute inset-0 bg-black" />
            </div>
            <div ref={tag} aria-hidden className={cn('pointer-events-none absolute left-0 top-0 hidden whitespace-nowrap bg-bone px-3 py-1.5 text-[0.95rem] font-medium text-night opacity-0 transition-opacity duration-150 [@media(hover:hover)]:block', !held && 'group-has-[[role=region]:hover]/laptop:opacity-100')}>
              Click to scroll the site
            </div>
          </>
        )}
      </div>
      <p className="mx-auto mt-3 text-center text-mist">
        The next version of uncappd.ch, not live yet.
        {tier !== 'off' && (
          <span className={cn('block text-bone', !ready && 'invisible')}>
            {touch ? (held ? 'Now swipe. Tap outside to let go.' : 'Tap the screen to scroll through it.') : held ? 'Now scroll. Click outside to let go.' : 'Click the screen to scroll through it.'}
          </span>
        )}
      </p>
    </div>
  )
}
