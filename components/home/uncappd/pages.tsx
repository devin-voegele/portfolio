import type { CSSProperties, ReactNode } from 'react'
import { chapters, desktop, mobile, parts, STATUS, type Part, type Site } from './sites'

const DIR = '/work/uncappd'
/** Which parts below the hero may load their pictures: up to this one. */
export type Loaded = number
export const ALL: Loaded = parts.length

const at = (part: Part, loaded: Loaded) => loaded >= parts.indexOf(part)

function Site({ site, children }: { site: Site; children: ReactNode }) {
  return (
    <div aria-hidden className="pointer-events-none relative select-none [&_img]:max-w-none" style={{ width: site.W, height: site.end }}>
      {children}
    </div>
  )
}

/** One section of the page. `pinned` ones hold still for as long as they are tall. */
function Room({ site, part, ground, pinned, children }: { site: Site; part: Part; ground?: string; pinned?: boolean; children?: ReactNode }) {
  const { top, h } = site.layout[part]
  return (
    <div data-part={part} className="absolute inset-x-0" style={{ top, height: h, background: ground }}>
      {pinned ? <div className="sticky top-0 overflow-hidden" style={{ height: site.H }}>{children}</div> : children}
    </div>
  )
}
const Strip = ({ src }: { src?: string }) => (src ? <img src={src} alt="" className="h-full w-full" /> : null)
const Stack = ({ name, srcs }: { name: string; srcs: (string | undefined)[] }) =>
  srcs.map((src, i) => <img key={i} data-u={name} src={src} alt="" className="absolute inset-0 h-full w-full" />)

type Layer = 'ridge' | 'skier' | 'line' | 'foot' | 'nav'
/** Same order as on the page: the ceiling hangs in front of everything but the text at the bottom. */
function Hero({ site, pre, at }: { site: Site; pre: string; at: Record<Layer, CSSProperties> }) {
  const layer = (k: Layer) => <img data-u={k} src={`${DIR}/${pre}${k}.webp`} alt="" className="absolute" style={at[k]} />
  return (
    <Room site={site} part="hero" pinned>
      <div data-u="stage" className="absolute inset-0 bg-[#8fcbee]">
        <div data-u="dim" className="absolute -inset-5 bg-[#0f1a33] opacity-0" />
        <canvas data-u="word" className="absolute inset-0 h-full w-full" />
        {layer('ridge')}
        {layer('skier')}
        {layer('line')}
        <canvas data-u="ceiling" className="invisible absolute inset-0 h-full w-full" />
      </div>
      {layer('foot')}
      {layer('nav')}
    </Room>
  )
}

/** The page on the laptop, 1440 x 900. */
export function DesktopPage({ loaded }: { loaded: Loaded }) {
  const site = desktop
  const { W, H, stairs } = site
  const pic = (part: Part, name: string = part) => (at(part, loaded) ? `${DIR}/${name}.webp` : undefined)
  const cut = (x: number, y: number) => ({ backgroundImage: at('stairs', loaded) ? `url(${DIR}/stairs.webp)` : undefined, backgroundSize: `${W}px ${H}px`, backgroundPosition: `${-x}px ${-y}px` })
  return (
    <Site site={site}>
      <Hero
        site={site}
        pre="hero-"
        at={{
          ridge: { left: -28.8, top: 621.1, width: 1497.6, height: 394.1 },
          skier: { left: 576, top: 90, width: 360, height: 304.5 },
          line: { left: 49, top: 117, width: 496, height: 139, transformOrigin: '0 100%' },
          foot: { left: 49, top: 828, width: 1342, height: 49 },
          nav: { left: 50, top: 14, width: 1341, height: 48 },
        }}
      />
      <Room site={site} part="intro" ground="#d52b16"><Strip src={pic('intro')} /></Room>
      <Room site={site} part="chapters" ground="#0f1a33" pinned><Stack name="chapter" srcs={chapters.map((n) => pic('chapters', n))} /></Room>
      <Room site={site} part="sides"><Strip src={pic('sides')} /></Room>
      <Room site={site} part="stairs" ground="#f4f6f5" pinned>
        <div className="absolute left-0 top-0 h-[420px] w-[960px]" style={cut(0, 0)} />
        {stairs.h.map((h, i) => (
          <div key={i} data-u="stair" className="absolute bottom-0 translate-y-full" style={{ left: stairs.w * i, width: stairs.w, height: h, ...cut(stairs.w * i, H - h) }} />
        ))}
        <Rider site={site} src={pic('stairs', 'rider')} />
      </Room>
      <Room site={site} part="score" ground="#0f1a33"><Strip src={pic('score')} /></Room>
      <Room site={site} part="before" ground="#f4f6f5" pinned><Stack name="before" srcs={[pic('before', 'before-1'), pic('before', 'before-2')]} /></Room>
      <Room site={site} part="join" ground="#0f1316"><Strip src={pic('join')} /></Room>
    </Site>
  )
}

/** UNCAPPD's own mobile layout, 390 x 794 under the phone's status bar. */
export function MobilePage({ loaded }: { loaded: Loaded }) {
  const site = mobile
  const { stairs, W } = site
  const pic = (part: Part, name: string = part) => (at(part, loaded) ? `${DIR}/m-${name}.webp` : undefined)
  const steps = pic('stairs', 'steps')
  return (
    <Site site={site}>
      <Hero
        site={site}
        pre="m-hero-"
        at={{
          ridge: { left: -3.6, top: 528, width: 400, height: 234 },
          skier: { left: 3.9, top: 214.4, width: 257.4, height: 217.5 },
          line: { left: 17, top: 83, width: 350, height: 98, transformOrigin: '0 100%' },
          foot: { left: 0, top: 681, width: 390, height: 113 },
          nav: { left: 19, top: 11, width: 353, height: 44 },
        }}
      />
      <Room site={site} part="intro" ground="#d52b16"><Strip src={pic('intro')} /></Room>
      <Room site={site} part="chapters" ground="#0f1a33" pinned><Stack name="chapter" srcs={chapters.map((n) => pic('chapters', n))} /></Room>
      <Room site={site} part="sides" ground={at('sides', loaded) ? undefined : '#d52b16'}>
        <Strip src={pic('sides')} />
        {/* his head, where it reaches up into the chapter above */}
        <img src={pic('sides', 'biker')} alt="" className="absolute" style={{ left: 7.8, top: -57.8, width: 382.2, height: 57.9 }} />
      </Room>
      <Room site={site} part="stairs" ground="#f4f6f5" pinned>
        <img data-u="head" src={pic('stairs', 'how')} alt="" className="absolute left-0 top-[80px]" style={{ width: W, height: 220 }} />
        <div data-u="row" className="absolute inset-y-0 left-0" style={{ width: stairs.w * 6 }}>
          {stairs.h.map((h, i) => (
            <div
              key={i}
              data-u="stair"
              className="absolute bottom-0 translate-y-full"
              style={{ left: stairs.w * i, width: stairs.w, height: h, backgroundColor: i < 5 ? '#0f1316' : '#d52b16', backgroundImage: steps && `url(${steps})`, backgroundSize: `${stairs.w * 6}px 420px`, backgroundPosition: `${-stairs.w * i}px ${i < 5 ? 0 : 32}px`, backgroundRepeat: 'no-repeat' }}
            />
          ))}
        </div>
        <Rider site={site} src={at('stairs', loaded) ? `${DIR}/rider.webp` : undefined} />
      </Room>
      <Room site={site} part="score" ground="#0f1a33"><Strip src={pic('score')} /></Room>
      <Room site={site} part="before" ground="#f4f6f5" pinned><Stack name="before" srcs={[pic('before', 'before-1'), pic('before', 'before-2')]} /></Room>
      <Room site={site} part="join" ground="#0f1316"><Strip src={pic('join')} /></Room>
    </Site>
  )
}

const Rider = ({ site, src }: { site: Site; src?: string }) => (
  <img data-u="rider" src={src} alt="" className="absolute left-0 top-0" style={{ width: site.stairs.rider[0], height: site.stairs.rider[1], transform: 'translate(-300px, 0)' }} />
)

/** Time, camera and battery. Takes the colour of the page below it, the way phone browsers do. */
export function StatusBar({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 text-[17px] font-semibold text-[#0f1316] data-[light]:text-[#f4f6f5]" style={{ height: STATUS + 1, background: '#8fcbee' }}>
      <span className="absolute left-[46px] top-[15px] leading-none tabular-nums">9:41</span>
      <span className="absolute left-1/2 top-[11px] h-[32px] w-[112px] -translate-x-1/2 rounded-full bg-black" />
      <svg viewBox="0 0 64 14" className="absolute right-[36px] top-[17px] h-[14px] w-[64px] fill-current">
        {[4, 7, 10, 13].map((h, i) => <rect key={h} x={i * 5} y={14 - h} width="3.4" height={h} rx="1" />)}
        <path d="M28 1.4c3 0 5.8 1.2 7.8 3.1l-1.7 1.9A9 9 0 0 0 28 4a9 9 0 0 0-6.1 2.4l-1.7-1.9A11.3 11.3 0 0 1 28 1.4ZM28 6.4c1.7 0 3.3.7 4.5 1.7L28 13.2l-4.5-5.1c1.2-1 2.8-1.7 4.5-1.7Z" />
        <rect x="41" y="1.5" width="20" height="11" rx="3.4" className="fill-none stroke-current opacity-50" />
        <rect x="42.8" y="3.3" width="16.4" height="7.4" rx="1.9" />
        <rect x="62" y="5" width="1.6" height="4" rx=".8" className="opacity-50" />
      </svg>
    </div>
  )
}
