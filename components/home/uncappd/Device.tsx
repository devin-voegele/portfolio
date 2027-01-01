'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { gsap } from '@/lib/gsap'
import { hasWebGL2 } from '@/lib/quiet'
import { usePerfMode } from '@/components/providers/PerfProvider'
import { ALL, DesktopPage, MobilePage, StatusBar } from './pages'
import { clamp, damp, quiet } from './maths'
import { desktop, mobile, parts, STATUS } from './sites'

type Kind = 'laptop' | 'phone'
/** `fit`: how large one pixel of the page ends up on a stage of w x h */
const kinds = {
  laptop: { site: desktop, top: 0, fit: (w: number) => (w * 0.68) / desktop.W, round: 'rounded-[10px]', load: () => import('./laptop') },
  phone: { site: mobile, top: STATUS, fit: (_: number, h: number) => h / 900, round: 'rounded-[50px]', load: () => import('./phone') },
}
// the same line as `md:` below, so the picture, the box and the model always agree
const SMALL = '(max-width: 767px)'
const kindNow = (): Kind => (window.matchMedia(SMALL).matches ? 'phone' : 'laptop')
const loadAll = (kind: Kind) => Promise.all([kinds[kind].load(), import('./kit'), import('./screen')])

/**
 * The UNCAPPD redesign concept on a device you can use: a laptop, or on small screens a phone
 * with the site's own mobile layout. The lid opens (the phone turns round) with the page
 * scroll; then the site plays its own intro. Click or tap the screen and it turns to face
 * you, and the wheel, your finger or the arrow keys scroll the site instead of the page.
 * It never takes the scroll by itself. Without WebGL or with reduced motion: a picture.
 */
export function Device({ className }: { className?: string }) {
  const tier = usePerfMode()
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const glass = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const status = useRef<HTMLDivElement>(null)
  const shine = useRef<HTMLDivElement>(null)
  const dim = useRef<HTMLDivElement>(null)
  const tag = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [kind, setKind] = useState<Kind>('laptop')
  const [ready, setReady] = useState(false)
  const [still, setStill] = useState(false) // no 3D here: show the picture
  const [loaded, setLoaded] = useState(0)
  const [held, setHeld] = useState(false)
  const [touch, setTouch] = useState(false)
  const hold = useRef(false)

  useEffect(() => {
    const el = stage.current
    if (!el) return
    if (tier === 'off') return setStill(true)
    setStill(false)
    const small = window.matchMedia(SMALL)
    const pick = () => setKind(kindNow())
    let gone = false
    let early = 0
    let io: IntersectionObserver | undefined
    void quiet(600).then(() => {
      if (gone) return
      if (!hasWebGL2()) return setStill(true)
      const start = () => {
        clearTimeout(early)
        io?.disconnect()
        pick()
        small.addEventListener('change', pick)
        setTouch(window.matchMedia('(pointer: coarse)').matches)
        setNear(true)
      }
      // Set up in a quiet moment after the page has loaded, or a few screens ahead of a fast
      // reader, so the device is there before anyone arrives. With data saver only the latter.
      io = new IntersectionObserver(([e]) => e.isIntersecting && start(), { rootMargin: '2600px 0px' })
      const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      early = window.setTimeout(() => {
        if (!saver) void quiet(1000).then(() => gone || start())
      }, 2200)
      io.observe(el)
    })
    return () => {
      gone = true
      clearTimeout(early)
      io?.disconnect()
      small.removeEventListener('change', pick)
    }
  }, [tier])

  useEffect(() => {
    if (!near || tier === 'off') return
    const { site, fit } = kinds[kind]
    const phone = kind === 'phone'
    let gone = false
    let stop = () => {}
    loadAll(kind).then(async ([{ createModel }, { Color }, { createScreen }]) => {
      const [el, cv, gl, sc] = [stage.current, canvas.current, glass.current, page.current]
      if (gone || !el || !cv || !gl || !sc) return
      const model = await createModel(cv, phone || tier === 'full' ? 2 : 1.5)
      if (gone) return model.dispose()
      stop = model.dispose
      await model.warm()
      if (gone) return
      const inner = sc.firstElementChild as HTMLElement
      const screen = createScreen(sc, site)
      stop = () => {
        screen.dispose()
        model.dispose()
      }
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches

      const tone = new Color('#8fcbee')
      const goal = new Color()
      const pointer = { x: 0, y: 0, on: false }
      const tilt = { x: 0, y: 0 }
      let armed = false
      let mine = false // somebody took it: the page no longer scrolls it
      let upTo = 0
      let bar = ''
      let vh = window.innerHeight
      let box = { top: 0, w: 0, h: 1 }
      const measure = () => {
        const r = el.getBoundingClientRect()
        vh = window.innerHeight
        const same = r.width === box.w && r.height === box.h
        box = { top: r.top + window.scrollY, w: r.width, h: r.height }
        if (same) return
        model.resize(r.width, r.height)
        screen.scale(Math.min(2, fit(r.width, r.height) * window.devicePixelRatio))
      }
      measure()
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      ro.observe(document.body) // something above changed its height

      const load = (n: number) => {
        if (n > upTo) setLoaded((upTo = n))
      }
      /** The laptop gets everything at once, the phone only what is coming up. */
      const loadFrom = (y: number) => {
        if (!phone) return load(ALL)
        let n = upTo
        while (n < parts.length - 1 && site.layout[parts[n + 1]].top < y + site.H * 3) n++
        load(n)
      }

      const tick = (_: number, ms: number) => {
        const dt = Math.min(0.04, ms / 1000)
        const top = box.top - window.scrollY
        if (top > vh * 1.1 || top + box.h < -vh * 0.1) {
          if (hold.current) release()
          return
        }
        const mid = (top + box.h / 2) / vh
        // laptop: from the moment the base is on screen until it stands in the middle
        const from = phone ? vh * 0.7 : vh - box.h * 0.72
        const to = Math.min(from - vh * 0.26, (vh - box.h) / 2 + vh * (phone ? 0.08 : 0.06))
        const open = model.move({ open: clamp((from - top) / (from - to)), held: hold.current, tx: tilt.x, ty: tilt.y }, dt)

        // the site's own entrance, each time the device opens
        if (open < 0.4 && !armed && !mine) {
          armed = true
          sc.scrollTop = 0
          screen.arm()
        }
        if (open > 0.95 && armed) {
          armed = false
          screen.release()
        }
        // on its way out it scrolls a little by itself: the ceiling comes down and bursts
        if (!mine && !armed) {
          const y = clamp((0.42 - mid) / 0.45) * 1000
          const next = damp(sc.scrollTop, y, 8, dt)
          if (Math.abs(next - sc.scrollTop) > 0.5) sc.scrollTop = next
        }
        const y = sc.scrollTop
        if (mine) loadFrom(y)
        screen.frame(dt, y, pointer)

        goal.set(site.toneAt(y))
        if (Math.abs(tone.r - goal.r) + Math.abs(tone.g - goal.g) + Math.abs(tone.b - goal.b) < 0.004) tone.copy(goal)
        else tone.lerp(goal, 1 - Math.exp(-(phone ? 14 : 5) * dt))
        if (status.current) {
          const c = tone.getStyle()
          if (c !== bar) {
            status.current.style.background = bar = c
            status.current.toggleAttribute('data-light', tone.r * 0.3 + tone.g * 0.6 + tone.b * 0.1 < 0.35)
          }
        }
        const shown = model.draw(tone)
        if (!shown) return
        const { css, power, yaw } = shown
        // transparent, not hidden: Tab has to find it while the lid is still down
        gl.style.opacity = css ? '1' : '0'
        gl.style.pointerEvents = css ? 'auto' : 'none'
        if (css) gl.style.transform = css
        inner.style.visibility = css && power > 0 ? '' : 'hidden'
        if (dim.current) dim.current.style.opacity = String(1 - power)
        if (shine.current) shine.current.style.transform = `translate3d(${(-yaw * site.W * 0.625 - site.W * 0.14).toFixed(1)}px,0,0)`
      }
      // the first drawing is the expensive one: do it now, while nobody can see it
      await quiet()
      if (gone) return ro.disconnect()
      model.draw(tone)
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
        if (fine && !phone) load(ALL)
      }
      const out = () => void (pointer.on = false)
      const leave = () => void (tilt.x = tilt.y = 0)
      // a finger on the mountain lifts the letters, like on the real page
      let lift = 0
      const press = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') return
        over(e)
        clearTimeout(lift)
        lift = window.setTimeout(out, 900)
      }
      const release = () => {
        hold.current = false
        setHeld(false)
        if (document.activeElement === sc) sc.blur()
      }
      const grab = () => {
        mine = true
        loadFrom(sc.scrollTop)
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
        // the phone is nearly as tall as the window: bring all of it into view first
        if (phone && !hold.current) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        sc.focus({ preventScroll: true })
        grab()
      }
      const focus = () => {
        if (sc.matches(':focus-visible')) el.scrollIntoView({ block: 'center', behavior: 'instant' })
        grab()
      }
      sc.addEventListener('pointerdown', press, { passive: true })
      sc.addEventListener('click', click)
      sc.addEventListener('focus', focus)
      sc.addEventListener('blur', release)
      document.addEventListener('pointerdown', outside)
      document.addEventListener('keydown', esc)
      setReady(true)
      // A second graphics context while the first is still compiling would make the page wait in line.
      void model.idle().then(() => quiet(1500)).then(() => {
        if (!gone) void screen.build(() => gone)
      })

      stop = () => {
        gsap.ticker.remove(tick)
        ro.disconnect()
        clearTimeout(lift)
        el.removeEventListener('pointermove', at)
        el.removeEventListener('pointerleave', leave)
        sc.removeEventListener('pointermove', over)
        sc.removeEventListener('pointerleave', out)
        sc.removeEventListener('pointerdown', press)
        sc.removeEventListener('click', click)
        sc.removeEventListener('focus', focus)
        sc.removeEventListener('blur', release)
        document.removeEventListener('pointerdown', outside)
        document.removeEventListener('keydown', esc)
        screen.dispose()
        model.dispose()
      }
    }).catch((e) => {
      console.warn(`The ${kind} did not load, showing a picture.`, e)
      if (!gone) setStill(true)
    })
    return () => {
      gone = true
      stop()
      hold.current = false
      setHeld(false)
      setReady(false)
      setLoaded(0)
    }
  }, [near, tier, kind])

  const { site, top, round } = kinds[kind]
  return (
    <div className={className}>
      <div ref={stage} className="group/device relative -mx-gutter h-[min(88svh,178vw)] md:mx-0 md:aspect-[1.42] md:h-auto">
        {/* only for those who will not get the device: shown first and swapped, it looked like a glitch */}
        <div className={cn('absolute inset-0 [@media(scripting:none)]:opacity-100', !still && 'opacity-0')}>
          <Image
            src="/work/uncappd-hero.webp"
            alt="My concept for the UNCAPPD homepage: a skier in mid-air over a wordmark whose red letters climb like a mountain range, under the line “The place where everything begins.”"
            fill
            sizes="(min-width: 1024px) 70vw, 92vw"
            className="hidden object-contain px-[4%] pb-[10%] pt-[3%] md:block"
          />
          <Image
            src="/work/uncappd-mobile.webp"
            alt="My concept for the UNCAPPD homepage on a phone: a skier in mid-air in front of a wordmark whose red letters climb up out of the mountains, under the line “The place where everything begins.”"
            fill
            sizes="92vw"
            className="object-contain md:hidden"
          />
        </div>
        {near && tier !== 'off' && (
          <div key={kind} className="contents">
            <canvas ref={canvas} aria-hidden className={cn('pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500', !ready && 'opacity-0')} />
            <div ref={glass} className={cn('pointer-events-none absolute left-0 top-0 isolate origin-top-left overflow-hidden bg-black opacity-0', round)} style={{ width: site.W, height: site.H + top }}>
              <div
                ref={page}
                tabIndex={0}
                role="region"
                aria-label={`My concept for the UNCAPPD site on a ${kind}. Scroll it with the arrow keys, leave with Escape.`}
                data-lenis-prevent={held ? '' : undefined}
                className={cn('absolute inset-x-0 bottom-0 cursor-pointer outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', held ? 'cursor-default overflow-y-auto' : 'overflow-hidden')}
                style={{ top, overscrollBehavior: 'auto' }}
              >
                {kind === 'phone' ? <MobilePage loaded={loaded} /> : <DesktopPage loaded={loaded} />}
              </div>
              {kind === 'phone' && <StatusBar ref={status} />}
              <div ref={shine} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[62.5%] bg-[linear-gradient(105deg,transparent_38%,rgba(255,255,255,0.07)_38.4%,rgba(255,255,255,0.03)_66%,transparent_66.4%)]" />
              <div ref={dim} aria-hidden className="pointer-events-none absolute inset-0 bg-black" />
            </div>
            <div ref={tag} aria-hidden className={cn('pointer-events-none absolute left-0 top-0 hidden whitespace-nowrap bg-bone px-3 py-1.5 text-[0.95rem] font-medium text-night opacity-0 transition-opacity duration-150 [@media(hover:hover)]:block', !held && 'group-has-[[role=region]:hover]/device:opacity-100')}>
              Click to scroll the site
            </div>
          </div>
        )}
      </div>
      <p className="mx-auto mt-3 text-center text-mist">
        My redesign concept for uncappd.ch.
        {!still && (
          <span className={cn('block text-bone', !ready && 'invisible')}>
            {touch ? (held ? 'Now swipe. Tap outside to let go.' : 'Tap the screen to scroll through it.') : held ? 'Now scroll. Click outside to let go.' : 'Click the screen to scroll through it.'}
          </span>
        )}
      </p>
    </div>
  )
}
