import type { ReactNode } from 'react'
import Link from 'next/link'

/**
 * Docs bodies, keyed by slug (see lib/docs.ts for the nav/order).
 * Rendered inside a .prose-dv wrapper, so these are plain semantic blocks.
 */

const Overview = (
  <>
    <p>
      This is the engineering documentation for <strong>voegele.dev</strong>, the site you are reading from, and the
      projects behind it. It is written from the inside: how things are built, why the decisions were made, and where
      the interesting trade-offs live.
    </p>
    <ul>
      <li>
        <strong>The Site</strong> covers this portfolio as a piece of engineering: architecture, the flock, the
        performance model, motion and SEO.
      </li>
      <li>
        <strong>Projects</strong> has reference notes on things I have built or plan to build.
      </li>
    </ul>

    <h2>The one principle</h2>
    <p>
      <strong>One big thing at a time.</strong> There is a single 3D scene, it is sized to the machine it runs on, and
      it stops when it is not needed: on hidden tabs, while the physics pit is on screen, and on every page made for
      reading, like this one.
    </p>

    <h2>Narrative vs reference</h2>
    <p>
      These docs are reference material. The story-shaped version, with debugging tales and build write-ups, lives
      in <Link href="/blog">Writing</Link>.
    </p>
  </>
)

const Architecture = (
  <>
    <p>
      voegele.dev is a single <strong>Next.js 16</strong> application (App Router, Turbopack) on{' '}
      <strong>React 19</strong> and <strong>TypeScript</strong>, styled with Tailwind plus a layer of hand-written CSS
      variables. It deploys to Vercel from <code>main</code>.
    </p>

    <h2>Routes</h2>
    <ul>
      <li><code>/</code>: the home page</li>
      <li><code>/work/[project]</code>: case studies</li>
      <li><code>/lab</code>: Signal Pit, the physics sandbox</li>
      <li><code>/seo</code> and <code>/de/seo</code>: the SEO services page in English and German</li>
      <li><code>/blog</code> and <code>/blog/[post]</code>: writing, one static route per post</li>
      <li><code>/docs</code>: this documentation</li>
    </ul>

    <h2>Rendering</h2>
    <p>
      Almost everything is statically prerendered. The docs are the exception: they read the request host to serve
      clean URLs on the subdomain and set canonicals per host, which makes them dynamic. That trade-off is deliberate
      and contained; see <em>SEO &amp; Metadata</em>.
    </p>

    <h2>Layout of the code</h2>
    <pre><code>{`components/
├── flock/        # the scene: shapes, shaders, stage, spots
├── site/         # nav, footer, headlines, wires, buttons
├── home/         # home page sections, in page order
├── work/ seo/    # case study shell, SEO landing page
├── lab/          # SignalPit (three + rapier, self-contained)
├── blog/ docs/   # reading shells and docs content
└── providers/    # PerfProvider (tiering)

lib/              # projects, posts and docs registries, gsap, seo
DESIGN.md         # the design brief: palette, type, motion, rules`}</code></pre>
  </>
)

const Performance = (
  <>
    <p>
      The site has to feel instant on a modest Windows laptop. Three things take care of that: tiers, a bird count that
      can drop at any moment, and knowing when to stop.
    </p>

    <h2>Tiers: PerfProvider</h2>
    <p>
      <code>PerfProvider</code> puts the machine into one of three tiers and mirrors it onto the document element so
      CSS can react:
    </p>
    <pre><code>{`type PerfTier = 'full' | 'reduced' | 'off'

// prefers-reduced-motion            → 'off'
// < 768px or ≤ 4 cores              → 'reduced'
// median of 60 frames over 20 ms    → 'reduced'
// otherwise                         → 'full'

document.documentElement.dataset.perf = tier`}</code></pre>
    <p>
      The sample starts 1.5 seconds after load and uses the median, because hydration makes the first frames slow on
      perfectly fast machines. A steady 30 fps is read as a battery saver, not as a weak GPU.
    </p>
    <ul>
      <li><strong>full</strong>: 5,184 birds, and the physics pit runs on the homepage</li>
      <li><strong>reduced</strong>: 2,700 birds, 1,600 on phones, and the pit is a link to the lab</li>
      <li><strong>off</strong>: no scene at all. Line drawings take its place and every text is there from the start</li>
    </ul>

    <h2>Dropping birds</h2>
    <p>
      If frames still take too long, the scene cuts its instance count by 40% and measures again. If that made no
      difference, the birds were not the problem, so they come back.
    </p>

    <h2>Knowing when to stop</h2>
    <ul>
      <li>Three.js loads only on pages that ask for the flock, after they are interactive</li>
      <li>The loop stops on hidden tabs and while the Signal Pit is on screen</li>
      <li>The pit cancels its own frame loop once every body is asleep</li>
      <li>Blog and docs never load any of it</li>
    </ul>
  </>
)

const Flock = (
  <>
    <p>
      The site has one scene: a flock that writes the name, draws a sign for
      every project and sits down on a wire at the end. It is one canvas in the root layout, which is why the birds
      carry on flying when you change pages.
    </p>

    <h2>Two textures, one draw call</h2>
    <p>
      Every bird is one texel. Position and velocity live in two 72 × 72 float textures, and a fragment shader writes
      the next state of both in a single pass (WebGL2 multiple render targets, ping-pong). The birds are one instanced
      mesh of 15 triangles that reads its position from those textures in the vertex shader. JavaScript never touches a
      single bird.
    </p>

    <h2>Search that the birds write</h2>
    <p>
      Press <code>Ctrl K</code> or <code>/</code> and type. Each letter gets its own squad: birds drop out of the
      background to fill it, and fly off when you delete it, while the letters around it stay put. That works because
      every glyph is sampled once, in an order where any first part is already evenly spread, so a squad can shrink
      without a reshuffle. The results come from the same lists the pages are built from, and typos are forgiven only
      when nothing matches as typed.
    </p>

    <h2>Steering, not tweening</h2>
    <p>
      A form is only a texture with one target per bird. Birds steer towards it with limited speed and turning, so
      there is nothing to interrupt: change the target halfway and they curve off to the new one. Each target also
      carries a mode:
    </p>
    <ul>
      <li><strong>hover</strong>: hold a place, for letters and the logo</li>
      <li><strong>flow</strong>: fly along a path, for the project signs</li>
      <li><strong>perch</strong>: land on a wire, fold the wings, turn side on</li>
      <li><strong>roam</strong>: join the murmuration</li>
    </ul>
    <p>
      The murmuration is a shortcut. A real flock looks at its neighbours; here every bird circles inside one soft body
      that slow waves stretch and bend. It costs a fraction and looks close enough that the sliders on the home page
      can treat separation, alignment and cohesion as properties of that body.
    </p>

    <h2>The page is the choreography</h2>
    <pre><code>{`<FlockSpot form="metafix" className="aspect-square" />`}</code></pre>
    <p>
      That is the whole interface. The spot closest to the middle of the screen gets the flock, scaled to the
      element. The name is sampled from the actual letters on the page, so it fits at any size. A spot also renders a
      line drawing on the server, which is what you see without WebGL or with reduced motion.
    </p>
  </>
)

// Retired pieces keep their page (the URLs are public) with a note on top.
const Retired = ({ what }: { what: string }) => (
  <blockquote>
    <p>{what} was part of the design until December 2026. This page describes how it worked.</p>
  </blockquote>
)

const LiquidGlass = (
  <>
    <Retired what="Liquid glass" />
    <p>
      The card surfaces across the site are real translucent glass: a tinted background, a gradient{' '}
      <strong>specular rim</strong>, and a shine that tracks the cursor. The system is three pieces —
      a CSS class, a tier-gated blur, and a shared pointer tracker.
    </p>

    <h2>The .lq surface</h2>
    <p>
      <code>.lq</code> sets the translucent background and an inset highlight; a masked{' '}
      <code>::before</code> paints the 1px gradient rim that gives the edge its lit-from-above look:
    </p>
    <pre><code>{`.lq::before {
  content: '';
  position: absolute; inset: 0;
  padding: 1px; border-radius: inherit;
  background: linear-gradient(160deg,
    rgba(255,255,255,0.26), rgba(118,160,255,0.10), rgba(255,255,255,0.12));
  -webkit-mask: linear-gradient(#000 0 0) content-box,
                linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;          /* show only the 1px frame */
  pointer-events: none;
}`}</code></pre>

    <h2>The blur is applied in JS, on purpose</h2>
    <p>
      The actual <code>backdrop-filter</code> blur ships only on <code>data-perf="full"</code> — but
      it is set as an inline style from <code>PerfProvider</code>, not in the stylesheet. That is
      because Turbopack&apos;s CSS pipeline (Lightning CSS) was stripping the declaration out of the
      compiled stylesheet entirely. Inline styles cannot be stripped, and gating in JS means weak
      machines skip the cost. The full debugging story is in{' '}
      <Link href="/blog/turbopack-ate-my-backdrop-filter">this post</Link>.
    </p>

    <h2>GlareField</h2>
    <p>
      <code>GlareField</code> wraps a group of cards and attaches a single <code>pointermove</code>{' '}
      listener. It writes the pointer position into CSS custom properties on every{' '}
      <code>.lq-glare</code> child, so one light source slides across a whole group of cards as if they
      were a single sheet of glass:
    </p>
    <pre><code>{`// per card, in local coordinates:
el.style.setProperty('--gx', px - rect.left + 'px')
el.style.setProperty('--gy', py - rect.top + 'px')
el.style.setProperty('--glow', '1')   // 0 on pointer-leave`}</code></pre>
    <p>
      Card rectangles are re-collected on scroll so the shine stays aligned, and the whole thing is
      inert until the pointer enters — no idle cost, fine pointers only.
    </p>
  </>
)

const SignalGrid = (
  <>
    <Retired what="The signal grid" />
    <p>
      The hero sits on a field of dots rendered to a 2D canvas. The dots behave like a liquid surface:
      the cursor pushes them aside and lights them up, a click sends a shockwave through the field,
      and an intro ripple fires as the page settles in.
    </p>

    <h2>How it moves</h2>
    <p>
      Each dot has a rest position, an offset, a velocity and an energy value, all held in flat typed
      arrays. Every frame applies forces, then a spring pulls each dot back toward rest while its light
      energy decays:
    </p>
    <ul>
      <li><strong>Pointer</strong> — dots within a radius get a radial push and a brightness boost</li>
      <li><strong>Bursts</strong> — a click (or the intro) spawns an expanding ring that hits dots as it passes</li>
      <li><strong>Spring + decay</strong> — offsets ease back to zero, energy fades, colour ramps blue → cyan → violet</li>
    </ul>

    <h2>And how it stops</h2>
    <p>
      The loop accumulates total activity each frame. Once that falls below a threshold with no recent
      pointer and no live bursts, it snaps everything to rest, paints one clean frame, and cancels
      itself. It is perf-tiered (dot spacing and pixel ratio scale with the tier) and renders a single
      static constellation under reduced motion — no listeners, no loop.
    </p>
  </>
)

const SignalPit = (
  <>
    <p>
      <Link href="/lab">Signal Pit</Link> is around 130 instanced spheres and cubes in an arena, with real rigid-body
      physics. The cursor is a force field, a click is a shockwave, and gravity is a button.
    </p>

    <h2>Stack</h2>
    <p>
      <strong>Three.js</strong> renders, <strong>Rapier</strong> (a Rust physics engine compiled to
      WASM) simulates. Both are imported dynamically inside the component, so the ~1.5 MB chunk loads
      only on <code>/lab</code> or when the homepage embed nears the viewport — never up front.
    </p>

    <h2>Two draw calls</h2>
    <p>
      All the bodies are drawn with two <code>InstancedMesh</code>es (one sphere, one cube). Each
      frame copies every body&apos;s transform from Rapier into the instance matrix, so 130 bodies cost
      two draw calls, not 130.
    </p>

    <h2>It sleeps</h2>
    <p>
      Rapier sleeps individual bodies when they stop; the pit extends that to the whole system. When
      every body reports <code>isSleeping()</code> and the pointer is idle, the render loop cancels
      itself. It also hard-pauses off-screen and on tab-hide, and the flock pauses while the pit is on
      screen, so only one scene ever runs.
    </p>

    <h2>Mobile</h2>
    <p>
      Two fixes made it phone-friendly: the camera fits itself to the viewport aspect so portrait
      screens see the whole arena, and <code>touch-action: pan-y</code> lets vertical swipes scroll the
      page while horizontal drags and taps drive the physics. The homepage embed only mounts the live
      pit on capable machines; everyone else gets a link to the lab. Full write-up in{' '}
      <Link href="/blog/signal-pit">the post</Link>.
    </p>
  </>
)

const Motion = (
  <>
    <p>
      The flock does most of the moving. The page itself keeps to a few things, built with <strong>GSAP</strong> and{' '}
      <strong>Lenis</strong>.
    </p>

    <h2>One ticker</h2>
    <p>
      Lenis runs off GSAP&apos;s ticker and feeds the scroll position into ScrollTrigger, so smooth scroll and
      scroll-driven animation never disagree. It only runs on pages with the flock; articles scroll natively.
    </p>
    <pre><code>{`lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add((t) => lenis.raf(t * 1000))
gsap.ticker.lagSmoothing(0)`}</code></pre>

    <h2>Wingspan</h2>
    <p>
      The display typeface, Anybody, has a width axis from 50 to 150. Headlines come in folded and spread while you
      scroll to them, and fold again if you go back. The width is scrubbed to the scroll position, so it never runs on
      its own.
    </p>

    <h2>Wires</h2>
    <p>
      The thin lines between things are cables. Cross one with the pointer and it bends with you, let go and it rings
      out, and any birds sitting there take off.
    </p>

    <h2>Reduced motion</h2>
    <p>With reduced motion there is no scene, no smooth scroll and no spreading type. Everything is simply there.</p>
  </>
)

const Seo = (
  <>
    <p>
      The site&apos;s canonical home is <strong>www.voegele.dev</strong>. SEO here is mostly about giving
      Google one clean, consistent identity, partly to correct a knowledge panel that mislabelled me.
    </p>

    <h2>Entity graph</h2>
    <p>
      <code>app/layout.tsx</code> ships a JSON-LD <code>@graph</code> with four linked nodes: a{' '}
      <strong>Person</strong> (stable <code>@id</code>, job title, employer, and <code>sameAs</code>{' '}
      links to GitHub, LinkedIn and Wikidata), the <strong>Organization</strong> I co-founded, a{' '}
      <strong>WebSite</strong> and a <strong>ProfilePage</strong>.
      Content pages add their own typed schema that points back at the same Person:
    </p>
    <ul>
      <li><strong>BlogPosting</strong> on each post, authored by the Person node</li>
      <li><strong>CreativeWork</strong> on each case study</li>
      <li><strong>BreadcrumbList</strong> on both</li>
    </ul>

    <h2>Sitemaps &amp; robots</h2>
    <p>
      One sitemap (<code>app/sitemap.ts</code>) lists the home page, blog, posts, case studies, lab and these docs.
      Retired pages and short copies of a case study stay reachable but carry <code>noindex</code>.
    </p>

    <h2>Principles</h2>
    <ul>
      <li>Consistency over volume: same name, title and links everywhere the entity appears</li>
      <li>Work first in the schema: role, employer, projects and profiles, nothing that is not already public</li>
      <li>&quot;Motorsport&quot;, never a direct &quot;Formula 1&quot; association</li>
    </ul>
  </>
)

const FormulaGod = (
  <>
    <p>
      A motorsport media &amp; marketing platform — content, branding and reach for the racing world,
      designed and built end to end.
    </p>
    <h2>At a glance</h2>
    <ul>
      <li><strong>Stack:</strong> Next.js, Framer Motion, Tailwind CSS</li>
      <li><strong>Role:</strong> solo design and development — brand, UI and code</li>
      <li><strong>Status:</strong> private / in development</li>
    </ul>
    <p>
      Motorsport media lives on feel — pace, contrast, drama — so the interface leans into a dark,
      high-contrast look with deliberate, motion-driven editorial layout. The full case study is on the
      main site: <Link href="/work/formulagod">/work/formulagod</Link>.
    </p>
  </>
)

const GetMoneyMap = (
  <>
    <p>
      A personal-finance visualization platform: interactive data mapping and budget tracking that
      makes money flows visible instead of abstract.
    </p>
    <h2>At a glance</h2>
    <ul>
      <li><strong>Stack:</strong> Next.js, TypeScript, Tailwind CSS</li>
      <li><strong>Idea:</strong> visualization first, numbers second — a picture of cash flow beats a table of transactions</li>
      <li><strong>Status:</strong> finished, currently offline</li>
    </ul>
    <p>
      The data model is typed from input through to the visualization, which keeps the charts honest.
      Full case study: <Link href="/work/getmoneymap">/work/getmoneymap</Link>.
    </p>
  </>
)

const Homelab = (
  <>
    <p>
      A planned self-hosted platform lab — built to run the same tooling I work with professionally, on
      my own hardware. It is honest about being a plan, not a running rack.
    </p>
    <h2>Planned architecture</h2>
    <ul>
      <li><strong>Kubernetes cluster</strong> — orchestration for self-hosted workloads</li>
      <li><strong>CI/CD runners</strong> — self-hosted pipeline runners</li>
      <li><strong>Self-hosted services</strong> — media, dashboards, internal tools</li>
      <li><strong>Monitoring &amp; alerting</strong> — metrics, logs, uptime</li>
      <li><strong>VPN / networking</strong> — segmented VLANs and secure remote access</li>
    </ul>
    <h2>Why</h2>
    <p>
      To get hands-on depth in infrastructure, networking and security — a safe place to run
      Kubernetes, CI/CD and self-hosted services on real hardware, and to break things and learn.
    </p>
  </>
)

export const docContent: Record<string, ReactNode> = {
  '': Overview,
  architecture: Architecture,
  'the-flock': Flock,
  performance: Performance,
  'liquid-glass': LiquidGlass,
  'signal-grid': SignalGrid,
  'signal-pit': SignalPit,
  motion: Motion,
  seo: Seo,
  'projects/formulagod': FormulaGod,
  'projects/getmoneymap': GetMoneyMap,
  'projects/homelab': Homelab,
}
