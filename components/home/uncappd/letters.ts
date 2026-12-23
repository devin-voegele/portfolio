/**
 * The UNCAPPD wordmark, taken over from the new uncappd.ch: every letter is drawn for
 * a given width, height and stroke, so it can grow without looking stretched. Kept as
 * close to that source as possible, so a change there is easy to bring over.
 */
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
interface Form { w: number; h: number; s: number; t: number }
const n = (v: number) => v.toFixed(1);
/** Rounded rectangle as a sub-path. `r` = corner radii: top-left, top-right, bottom-right, bottom-left. */
const box = (x: number, y: number, w: number, h: number, r: number[], rev = false) => {
  const m = Math.max(0, Math.min(w, h) / 2), [a, b, c, d] = r.map((v) => Math.max(0, Math.min(v, m))), X = x + w, Y = y + h, k = 0.42;
  if (w <= 0.2 || h <= 0.2) return "";
  return rev
    ? `M${n(x + a)} ${n(y)}C${n(x + a * k)} ${n(y)} ${n(x)} ${n(y + a * k)} ${n(x)} ${n(y + a)}V${n(Y - d)}C${n(x)} ${n(Y - d * k)} ${n(x + d * k)} ${n(Y)} ${n(x + d)} ${n(Y)}H${n(X - c)}C${n(X - c * k)} ${n(Y)} ${n(X)} ${n(Y - c * k)} ${n(X)} ${n(Y - c)}V${n(y + b)}C${n(X)} ${n(y + b * k)} ${n(X - b * k)} ${n(y)} ${n(X - b)} ${n(y)}Z`
    : `M${n(x + a)} ${n(y)}H${n(X - b)}C${n(X - b * k)} ${n(y)} ${n(X)} ${n(y + b * k)} ${n(X)} ${n(y + b)}V${n(Y - c)}C${n(X)} ${n(Y - c * k)} ${n(X - c * k)} ${n(Y)} ${n(X - c)} ${n(Y)}H${n(x + d)}C${n(x + d * k)} ${n(Y)} ${n(x)} ${n(Y - d * k)} ${n(x)} ${n(Y - d)}V${n(y + a)}C${n(x)} ${n(y + a * k)} ${n(x + a * k)} ${n(y)} ${n(x + a)} ${n(y)}Z`;
};
/** Path for one letter, baseline at y = 0, growing towards negative y. */
export function glyph(c: string, { w, h, s, t }: Form): string {
  const y = -h, R = w * 0.36, q = Math.max(2, R - s * 0.72), cw = w - 2 * s, tt = Math.min(t, h * 0.3), foot = Math.min(h * 0.36, w * 0.62);
  switch (c) {
    case "U": { const k = 0.42, a = Math.min(R, h * 0.5), b = Math.min(q, h * 0.4, Math.max(0, cw / 2)), i = -tt; return `M0 ${n(y)}V${n(-a)}C0 ${n(-a * k)} ${n(a * k)} 0 ${n(a)} 0H${n(w - a)}C${n(w - a * k)} 0 ${n(w)} ${n(-a * k)} ${n(w)} ${n(-a)}V${n(y)}H${n(w - s)}V${n(i - b)}C${n(w - s)} ${n(i - b * k)} ${n(w - s - b * k)} ${n(i)} ${n(w - s - b)} ${n(i)}H${n(s + b)}C${n(s + b * k)} ${n(i)} ${n(s)} ${n(i - b * k)} ${n(s)} ${n(i - b)}V${n(y)}Z`; }
    case "N": { const d = s * 1.12, slope = h / (1 + (0.74 * s) / Math.max(1, w - s - d)); return `M0 0V${n(y)}H${n(d)}L${n(w - s)} ${n(-(h - slope))}V${n(y)}H${n(w)}V0H${n(w - d)}L${n(s)} ${n(-slope)}V0Z`; }
    case "C": {
      // one outline from terminal to terminal, so there is no seam at the opening
      const k = 0.42, m = Math.min(R, h * 0.5), b = Math.max(0, Math.min(q, cw / 2, h / 2 - tt)), gap = h * 0.3 * Math.max(0, Math.min(1, cw / (w * 0.2))), lip = (h - gap) / 2, x = w - s, a = y + tt, i = -tt;
      return `M${n(w)} ${n(y + lip)}V${n(y + m)}C${n(w)} ${n(y + m * k)} ${n(w - m * k)} ${n(y)} ${n(w - m)} ${n(y)}H${n(m)}C${n(m * k)} ${n(y)} 0 ${n(y + m * k)} 0 ${n(y + m)}V${n(-m)}C0 ${n(-m * k)} ${n(m * k)} 0 ${n(m)} 0H${n(w - m)}C${n(w - m * k)} 0 ${n(w)} ${n(-m * k)} ${n(w)} ${n(-m)}V${n(-lip)}H${n(x)}V${n(i - b)}C${n(x)} ${n(i - b * k)} ${n(x - b * k)} ${n(i)} ${n(x - b)} ${n(i)}H${n(s + b)}C${n(s + b * k)} ${n(i)} ${n(s)} ${n(i - b * k)} ${n(s)} ${n(i - b)}V${n(a + b)}C${n(s)} ${n(a + b * k)} ${n(s + b * k)} ${n(a)} ${n(s + b)} ${n(a)}H${n(x - b)}C${n(x - b * k)} ${n(a)} ${n(x)} ${n(a + b * k)} ${n(x)} ${n(a + b)}V${n(y + lip)}Z`; }
    case "A": { const bar = Math.min(h * 0.24, w * 0.42); const k = 0.42, a = Math.min(R, h * 0.5), leg = cw > 0.3 ? `H${n(w - s)}V${n(-bar)}H${n(s)}V0` : ""; return `M0 0V${n(y + a)}C0 ${n(y + a * k)} ${n(a * k)} ${n(y)} ${n(a)} ${n(y)}H${n(w - a)}C${n(w - a * k)} ${n(y)} ${n(w)} ${n(y + a * k)} ${n(w)} ${n(y + a)}V0${leg}Z` + box(s, y + tt, cw, h - tt - bar - tt * 0.9, [q, q, 0, 0], true); }
    case "P": return box(0, y, w, h - foot, [0, R, R, 0]) + box(0, -foot - R, s, foot + R, [0, 0, 0, 0]) + box(s, y + tt, cw, h - foot - 2 * tt, [0, q, q, 0], true);
    case "D": return box(0, y, w, h, [0, R, R, 0]) + box(s, y + tt, cw, h - 2 * tt, [0, q, q, 0], true);
  }
  return "";
}

/** Drawn on a canvas instead of the original's SVG: there the browser re-plans its layers for every letter that grows. */
export class Word {
  private g: CanvasRenderingContext2D; private k = 1;
  /** a line across the whole width that holds the letters down: height on screen and bend */
  cap: { y: number; bend: number } | null = null;
  /** current and target height as a share of the frame height, plus speed */
  h: number[]; goal: number[]; v: number[]; 
  /** 0 = normal letters, 1 = counters and gaps closed to a solid wall */
  fill = 0; stiff = 120; drag = 13; bold = 0.335;
  /** px between the frame's bottom edge and each letter's own baseline, and how far the row may spill sideways */
  base: number[]; bleed = 0;
  constructor(public canvas: HTMLCanvasElement, public text: string, rest: number[], public w: number, public H: number, private pad: number) {
    this.h = [...rest]; this.goal = [...rest]; this.v = rest.map(() => 0); this.base = rest.map(() => 0); this.g = canvas.getContext("2d")!;
  }
  /** device pixels per layout pixel */
  scale(k: number) { this.k = k; this.canvas.width = Math.round((this.w + this.pad * 2) * k); this.canvas.height = Math.round(this.H * k); }
  /** letter widths differ a little, like in a real typeface */
  private static W: Record<string, number> = { U: 1, N: 1.06, C: 0.98, A: 1.02, P: 0.95, D: 1 };
  slots() { const e = this.bleed * this.fill, W = this.w + 2 * e, g = W * 0.0135 * (1 - this.fill), sum = [...this.text].reduce((a, c) => a + Word.W[c], 0), u = (W - g * (this.text.length - 1)) / sum; let x = -e; return [...this.text].map((c) => { const r = { x, w: u * Word.W[c] }; x += r.w + g; return r; }); }
  step(dt: number) { let live = false; for (let i = 0; i < this.h.length; i++) { const d = this.goal[i] - this.h[i]; this.v[i] += d * this.stiff * dt; this.v[i] *= Math.exp(-this.drag * dt); this.h[i] += this.v[i] * dt; if (Math.abs(d) > 0.0004 || Math.abs(this.v[i]) > 0.0008) live = true; } return live; }
  draw() {
    const { g, k, cap, pad } = this, W = this.w + pad * 2;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, this.H); g.fillStyle = "#d52b16";
    this.slots().forEach(({ x, w }, i) => {
      const s = w * lerp(this.bold, 0.505, this.fill), h = Math.max(6, this.h[i] * this.H);
      g.setTransform(k, 0, 0, k, (x + pad) * k, (this.H - this.base[i]) * k);
      g.fill(new Path2D(glyph(this.text[i], { w: w + this.fill, h, s, t: Math.min(s * 0.92, w * 0.33) + this.fill * h * 0.5 })));
    });
    // the last hairlines between the letters, where the original turns the ground red
    if (this.fill > 0.9) { g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = Math.min(1, (this.fill - 0.9) / 0.09); g.fillRect(0, 0, W, this.H); g.globalAlpha = 1; }
    if (!cap) return;
    g.setTransform(k, 0, 0, k, 0, 0); g.strokeStyle = "#0f1316"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, cap.y + cap.bend * 0.4); g.quadraticCurveTo(W / 2, cap.y - cap.bend * 0.8, W, cap.y + cap.bend * 0.4); g.stroke();
  }
}

/** Height of the hero ridge from left to right, 0 = top edge of hero-ridge.webp. */
export const SKYLINE = [0.01,0.033,0.026,0.012,0.019,0.041,0.048,0.076,0.097,0.138,0.15,0.133,0.126,0.131,0.143,0.171,0.18,0.19,0.195,0.211,0.225,0.237,0.25,0.263,0.276,0.306,0.314,0.325,0.33,0.333,0.333,0.321,0.307,0.288,0.259,0.256,0.25,0.259,0.268,0.282,0.306,0.325,0.342,0.358,0.37,0.364,0.34,0.326,0.332,0.33,0.326,0.351,0.345,0.326,0.295,0.263,0.218,0.19,0.214,0.221,0.216,0.216,0.211,0.183,0.159,0.123,0.1,0.121,0.135,0.13,0.13,0.138,0.149,0.152,0.149,0.169,0.173,0.168,0.164,0.154,0.133,0.126,0.117,0.126,0.131,0.13,0.124,0.112,0.121,0.105,0.081,0.079,0.086,0.098,0.098,0.098,0.112,0.121,0.116,0.104,0.092,0.083,0.069,0.057,0.048,0.036,0.038,0.048,0.057,0.059]
