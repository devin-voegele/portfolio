# The Flock — design brief for voegele.dev

Source of truth for the look and the motion. Written December 2026 with the
`premium-web-ui` and `signature-motion` skills. If something here and a skill
disagree, this file wins.

## Fixed (from Devin)

- Dark only. No serif, no red, Geist for body text, violet `#7043EC` is the brand colour.
- The V logo stays. It already looks like a bird in flight.
- No face photos, no town, no coordinates. "Motorsport", never a racing series by name.
- The blog stays simple: no flock, no smooth scroll, nothing between reader and text.
- Real numbers only, no invented metrics.

## Concept

**One flock carries the whole site.** Thousands of starlings fly behind the page.
They write the surname, become the V of the logo, draw a sign for every project and
finally sit down on a wire. The idea doubles as the pitch: many small parts, a few
clear rules, something that holds together. The page never explains where the birds
come from (Devin does not want the name translated).

## Axes

| Axis | Decision |
|---|---|
| Palette | Sampled from a starling: night `#0B0912`, bone `#EFE8D8`, violet `#7043EC`, petrol `#4FC9AE`, straw `#F2CC5C`. The sky changes per chapter: night, plum, petrol, violet |
| Type | Anybody (width axis 50–150) for display, Geist for text, Geist Mono only for code. Expressive move: **wingspan**. Headlines open from folded to spread |
| Archetype | Poster hero, then scrollytelling over one fixed canvas. Lists for anything list-shaped |
| Ground | Flat sky colour + one live WebGL flock. No gradients, no glow, no grain |
| Shape | The blade: one slanted cut taken from the logo, on buttons and image frames. Radius 0. Rules are **wires** |
| Motion | Physical and weighty in the flock, quick in the UI |
| Signature | The flock: GPU simulation, scatters from the pointer, shimmers when it banks |
| Supporting | Wires that pluck when crossed, headlines that spread their width. Nothing else |
| 3D level | 3–4: one persistent scene |

## Rules

- Straw is for actions and the two dots of the ö. If everything is straw, nothing is.
- One canvas, in the root layout, so the flock survives page changes. The laptop (on phones: the
  phone) in the UNCAPPD chapter is the one exception, and it only draws when it moves.
- `<FlockSpot form="…">` is the only way to call the flock. It renders a line drawing
  on the server, which is what people without WebGL or with reduced motion see.
- Text never depends on the flock. The h1 is real text; birds replace the paint, not the words.
- No small caps label above every heading, no numbered sections, no arrows on every link.

## Performance

- Simulation and drawing are both on the GPU. Bird count is one number (`instanceCount`),
  so it can drop at runtime without rebuilding anything.
- Headlines change width in 1.25% steps on phones: every new width makes the browser cut the font again.
- `.page` is clipped sideways: the site on the device is laid out at full size before it is scaled down, and without the clip it made the whole page wider than a small phone. Test at 346 px.
- Full 5,184 birds, reduced 2,700, phones 1,600. DPR 1.5 at most.
- Never make the page wait for the graphics driver: ask for WebGL once and after the first paint
  (`lib/quiet.ts`), compile shaders with `compileAsync` before the first drawing, and create a second
  context only when the first one has finished (`model.idle()`). Each of these cost up to a second.
- The loop stops on hidden tabs, on the blog and docs, and while the Signal Pit is on screen.

## The finder

Search that the birds write. Opens from "Search" in the nav, Ctrl/Cmd K or `/`. The page
fades out, the sky goes to night, and every typed letter gets its own squad of birds
(`components/flock/words.ts`); deleting a letter sends its birds back into the murmuration.
Results come from the same lists the pages use (`lib/find.ts`), forgive typos and umlauts,
and update instantly: only the birds move, never the list. Pages without a flock (blog, docs, lab) get plain letters,
as does anyone without WebGL or with reduced motion. No shareable query URL on purpose, so
nobody can link to this site "writing" something for them.

## Floor 13

The studio has its own look, so here it is a project like the others (`app/work/floor13/`), plus one
line with a link in the contact section, on the SEO pages, in the footer and in the finder. Not in the
hero or the About text: this site says developer first. Its pictures are photographs of the live site
(`public/work/floor13/`, `m-` = phone); take new ones when the studio's site changes.

## Draw me a line

"Drop me a line" can be taken literally: drag across the contact headline and birds land on
what you drew (`components/home/DrawLine.tsx`). 1:1 under the pointer, then it pulls taut and
dips. Up to four lines, "Clear my lines" removes them, a tap only startles. On touch, sideways
strokes draw and up/down still scrolls. Not there without a flock.

## The first name unfolds

DEVIN is folded (62.5%) and opens where you point (`components/home/Unfold.tsx`): that letter
spreads on the width axis, the others fold to make room, the word never changes length. On a
spring. It sweeps through once on load to show that it can. Works with a finger; static with
reduced motion.

## The laptop, and the phone

The redesign concept for uncappd.ch on a 3D device you can use (`components/home/uncappd/`): a laptop, and
below 768 px a phone with the site's own mobile layout. `Device.tsx` ties it to the page,
`laptop.ts` and `phone.ts` are the three.js bodies, `kit.ts` the shader they share,
`pages.tsx` the two layouts, `sites.ts` their measurements, `screen.ts` what moves on them,
`ceiling.ts` the slab that bursts in the hero, taken over from UNCAPPD as it is.
The screen is real DOM laid on the glass with a CSS matrix, so it is sharp and scrolls natively.

- The lid follows the page scroll; the phone comes in with its back to you and turns round.
  Once it is open the UNCAPPD hero plays its own intro.
- It never takes the scroll by itself: click or tap the screen first, Escape or a click
  outside lets go. Until then the page only nudges it on the way out, enough
  for the ceiling to come down and burst.
- The keyboard is lit by whatever colour is on the screen; the phone's status bar takes it.
- The hero and the six steps are rebuilt live from UNCAPPD's own layers and code. Everything
  else is a picture of the page, in `public/work/uncappd/` (`m-` is the phone's, 780 px).
  The founders are left out on purpose: this shows the interface, not other people.
- The device is set up in a quiet moment after the page has loaded, in small steps, so it is
  there before anyone arrives. While it is not ready its place stays empty: the still picture
  is never shown first and swapped, that looked like a glitch.
- Everything below the hero loads later: on the laptop once somebody uses it, on the phone only
  the parts that are coming up.
- Without WebGL or with reduced motion: one picture (`uncappd-hero.webp`, `uncappd-mobile.webp`).
- One device on the whole site. A second one would turn it into a template.

What keeps it smooth, so please keep it: a page laid out at the size of the device (a desktop
page squeezed onto a phone was the lag), parts out of sight are `display: none`, the wordmark
is drawn on a canvas and not as SVG, nothing is drawn while nothing moves.

The source is version 2 (`uncappd/web-v2`, 1440 x 900 and 390 x 794). It is shown as Devin's concept,
because uncappd.ch itself stays different. When it changes: retake the pictures at both sizes and
check the numbers in `sites.ts`. If it ever goes live: caption in `Device.tsx`, state in
`Uncappd.tsx`, case study.
