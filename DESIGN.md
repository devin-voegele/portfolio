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
- One canvas, in the root layout, so the flock survives page changes. The laptop in the
  UNCAPPD chapter is the one exception, and it only draws when it moves.
- `<FlockSpot form="…">` is the only way to call the flock. It renders a line drawing
  on the server, which is what people without WebGL or with reduced motion see.
- Text never depends on the flock. The h1 is real text; birds replace the paint, not the words.
- No small caps label above every heading, no numbered sections, no arrows on every link.

## Performance

- Simulation and drawing are both on the GPU. Bird count is one number (`instanceCount`),
  so it can drop at runtime without rebuilding anything.
- Full 5,184 birds, reduced 2,700, phones 1,600. DPR 1.5 at most.
- The loop stops on hidden tabs, on the blog and docs, and while the Signal Pit is on screen.

## The finder

Search that the birds write. Opens from "Search" in the nav, Ctrl/Cmd K or `/`. The page
fades out, the sky goes to night, and every typed letter gets its own squad of birds
(`components/flock/words.ts`); deleting a letter sends its birds back into the murmuration.
Results come from the same lists the pages use (`lib/find.ts`), forgive typos and umlauts,
and update instantly: only the birds move, never the list. Pages without a flock (blog, docs, lab) get plain letters,
as does anyone without WebGL or with reduced motion. No shareable query URL on purpose, so
nobody can link to this site "writing" something for them.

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

## The laptop

The new uncappd.ch on a 3D laptop (`components/home/uncappd/`). `model.ts` is the three.js
body, `screen.ts` the scenes on the screen, `Laptop.tsx` ties them to the page. The screen is
real DOM laid on the glass with a CSS matrix, so it is sharp and scrolls natively.

- The lid follows the page scroll. When it is open the UNCAPPD hero plays its own intro.
- It never takes the scroll by itself: click or tap the screen first, Escape or a click
  outside lets go. Until then the page only nudges it a little on the way out.
- The keyboard is lit by whatever colour is on the screen.
- The hero and the six steps are rebuilt live from UNCAPPD's own layers and code. Everything
  else is a picture of the page, in `public/work/uncappd/` (1600 px, and 800 px for phones).
  The founders are left out on purpose: no face photos here.
- Hero layers load near the chapter, the rest only when somebody scrolls the laptop.
- Without WebGL or with reduced motion: one picture.
- One laptop on the whole site. A second one would turn it into a template.

When the new site changes or goes live: retake the pictures, and update the caption in
`Laptop.tsx`, the state in `Uncappd.tsx` and the case study.
