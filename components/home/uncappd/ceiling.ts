/**
 * The ceiling: a heavy slab that comes down on the wordmark, cracks under pressure and bursts.
 * Every piece's flight is a function of one number, so scrolling back puts the ceiling together again.
 * Taken over from the new uncappd.ch as it is (web-v2/src/ceiling.ts), so a change there is easy to bring over.
 * Plain WebGL 2. Stage units are CSS px, y points down, z towards the reader; the letters stand at z = 0.
 */
import { clamp } from "./maths";

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aL; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aD; layout(location=4) in vec4 aV; layout(location=5) in vec4 aX;
uniform vec2 uRes; uniform float uY, uT, uDeep, uPress, uCrack, uVp, uCam;
out vec3 vN; out vec2 vE; flat out float vKind; out float vFly;
mat3 turn(vec3 k, float a){ float s = sin(a), c = cos(a), q = 1. - c; return mat3(c+k.x*k.x*q, k.y*k.x*q+k.z*s, k.z*k.x*q-k.y*s, k.x*k.y*q-k.z*s, c+k.y*k.y*q, k.z*k.y*q+k.x*s, k.x*k.z*q+k.y*s, k.y*k.z*q-k.x*s, c+k.z*k.z*q); }
void main(){
  float t = max(0., uT - aD.w), fly = smoothstep(0., .07, t), H = uRes.y;
  // small pieces are as deep as the slab until they come loose, then they are chips
  float deep = mix(uDeep, min(uDeep, uRes.y * .012 + aD.z * .2), fly), near = exp(-aX.w * aX.w * 9.);
  vec3 l = vec3(aL.xy, (aL.z - .5) * deep);
  float strain = uPress * near * (1. - fly);
  mat3 R = turn(normalize(aX.xyz), aV.w * t + strain * .05 * sign(aX.x));
  vec3 p = vec3(aC.xy, uDeep * .5) + R * l; p.y += uY - strain * H * .022;
  // what has left over the top stays up there instead of raining down later
  float rise = aC.z > .5 ? min(t, -aV.y / 1.24) : t; p += vec3(aV.x * t, aV.y * rise + .62 * rise * rise, aV.z * t) * H;
  vec2 vp = vec2(uRes.x * .5, uVp); float cam = uCam, w = 1. - p.z / cam, f = 9., n = .02;
  gl_Position = vec4((vp.x * w + p.x - vp.x) / uRes.x * 2. - w, w - (vp.y * w + p.y - vp.y) / uRes.y * 2., (f + n) / (f - n) * w - 2. * f * n / (f - n), w);
  vN = R * aN; vE = aD.xy; vKind = aL.w; vFly = fly;
}`;
const FRAG = `#version 300 es
precision highp float; in vec3 vN; in vec2 vE; flat in float vKind; in float vFly; uniform float uCrack, uDpr, uGape; out vec4 o;
const vec3 INK = vec3(.059,.075,.086), SLATE = vec3(.30,.35,.40), PAPER = vec3(.957,.965,.961), UNDER = vec3(.105,.165,.29);
void main(){
  float lit = max(0., dot(normalize(vN), normalize(vec3(-.4,-.78,.48)))); vec3 face = mix(INK, SLATE, smoothstep(.5, 1., lit) * .8);
  vec3 c = vKind < .5 ? face : vKind > 2.5 ? mix(UNDER * .8, UNDER * 1.5, lit) : mix(vKind > 1.5 ? UNDER : INK, mix(vec3(.50,.58,.68), PAPER, smoothstep(.0, .85, lit)), vFly);
  // light comes through where the slab gives way, first above the letters, then further out
  float reach = clamp(uCrack * 1.25 - vE.y, 0., 1.), wide = reach * (1. - vFly) * uGape; float line = (1. - smoothstep(wide - .5, wide + .7 / uDpr, vE.x)) * step(.02, reach);
  o = vec4(mix(c, PAPER, vKind < .5 || (vKind > 1.5 && vKind < 2.5) ? line * (1. - vFly) : 0.), 1.);
}`;
const BEAM_V = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform vec2 uRes; out float vA; void main(){ vA = aP.z; gl_Position = vec4(aP.x / uRes.x * 2. - 1., 1. - aP.y / uRes.y * 2., 0., 1.); }`;
const BEAM_F = `#version 300 es
precision highp float; in float vA; out vec4 o; void main(){ o = vec4(vec3(.957,.965,.961) * vA, vA); }`;

type P2 = [number, number];
/** the part of a polygon that is closer to a than to b */
const cut = (poly: P2[], ax: number, ay: number, bx: number, by: number): P2[] => {
  const nx = bx - ax, ny = by - ay, m = (bx * bx + by * by - ax * ax - ay * ay) / 2, out: P2[] = [];
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], dp = p[0] * nx + p[1] * ny - m, dq = q[0] * nx + q[1] * ny - m; if (dp <= 0) out.push(p); if (dp < 0 !== dq < 0) { const k = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }
  return out;
};
/** always the same pieces for the same screen */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export interface Shot { /** lower edge of the slab on screen */ y: number; /** 0..1 how far the cracks have spread */ crack: number; /** seconds since the burst, driven by the scroll */ t: number }
export class Ceiling {
  private gl: WebGL2RenderingContext; private slab: WebGLProgram; private beam: WebGLProgram; private u: Record<string, WebGLUniformLocation | null> = {}; private ub: WebGLUniformLocation | null = null; private va: WebGLVertexArrayObject; private vb: WebGLVertexArrayObject; private bufA: WebGLBuffer; private bufB: WebGLBuffer; private count = 0; private W = 1; private H = 1; private dpr = 1; private gaps: number[] = []; private rays = new Float32Array(0); private clean = true;
  constructor(private canvas: HTMLCanvasElement, private lite: boolean) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" }); if (!gl) throw new Error("no webgl2"); this.gl = gl;
    const make = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p); return p; };
    this.slab = make(VERT, FRAG); this.beam = make(BEAM_V, BEAM_F); this.va = gl.createVertexArray()!; this.vb = gl.createVertexArray()!; this.bufA = gl.createBuffer()!; this.bufB = gl.createBuffer()!;
  }
  /** whether the driver is done, without making the page wait for the answer */
  compiled() { const gl = this.gl, ext = gl.getExtension("KHR_parallel_shader_compile"); return !ext || gl.isContextLost() || [this.slab, this.beam].every((p) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)); }
  /** second step, a moment later: by then the graphics driver has compiled the shaders on its own */
  link() {
    const gl = this.gl; for (const p of [this.slab, this.beam]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "ceiling shader"); for (const k of ["uRes", "uY", "uT", "uDeep", "uPress", "uCrack", "uVp", "uCam", "uDpr", "uGape"]) this.u[k] = gl.getUniformLocation(this.slab, k); this.ub = gl.getUniformLocation(this.beam, "uRes"); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  }
  /** `hits`: where the letters press, in stage px; `gaps`: the spaces between them, where light falls through */
  async shape(W: number, H: number, hits: number[], gaps: number[], dpr: number, pause: () => Promise<void>) {
    this.W = W; this.H = H; this.gaps = gaps; this.dpr = dpr; this.canvas.width = Math.round(W * this.dpr); this.canvas.height = Math.round(H * this.dpr); this.rays = new Float32Array(gaps.length * 18);
    // it breaks from a few points of impact: narrow splinters run outwards from each, and most of them snap once more
    const rnd = dice(11), x0 = -W * 0.05, x1 = W * 1.05, y0 = -H * 0.84, from = (this.lite ? [1, 4] : [1, 3, 5]).map((i) => hits[i]), polys: P2[][] = [], seeds: P2[] = [];
    from.forEach((ix, n) => [0.03, 0.095, 0.19, 0.32, 0.5, 0.74, 1.02].forEach((r, ring) => { const k = [4, 7, 11, 13, 15, 16, 16][ring]; for (let i = 0; i < k; i++) { const th = ((i + 0.5 + (rnd() - 0.5) * 0.8) / k) * Math.PI, d = r * H * (1 + (rnd() - 0.5) * 0.42), x = ix + Math.cos(th) * d * 1.1, y = -Math.sin(th) * d; if (x > x0 && x < x1 && y > y0 && from.every((f, m) => m === n || Math.abs(x - f) >= Math.abs(x - ix))) seeds.push([x, y]); } }));
    this.end = 0; const mid = (q: P2[]): P2 => [q.reduce((t, c) => t + c[0], 0) / q.length, q.reduce((t, c) => t + c[1], 0) / q.length], far = (x: number, py: number) => Math.min(...from.map((h) => Math.hypot((x - h) * 0.85, py))) / (H * 0.62), out: number[] = [];
    for (const [i, [sx, sy]] of seeds.entries()) {
      if (i % 14 === 13) await pause(); // in portions: all at once it was a hitch
      let q: P2[] = [[x0, y0], [x1, y0], [x1, 0], [x0, 0]]; for (let k = 0; k < seeds.length && q.length; k++) if (k !== i && Math.abs(seeds[k][1] - sy) < H * 0.55) q = cut(q, sx, sy, seeds[k][0], seeds[k][1]); if (q.length < 3) continue;
      if (rnd() < 0.72) { const [cx, cy] = mid(q), a = rnd() * Math.PI, nx = Math.cos(a), ny = Math.sin(a); polys.push(cut(q, cx - nx, cy - ny, cx + nx, cy + ny), cut(q, cx + nx, cy + ny, cx - nx, cy - ny)); } else polys.push(q);
      // nothing larger than this: a boulder in front of the reader hides the letters
      for (let k = polys.length - 1, end = k - 1, most = Math.min(H * 0.2, W * 0.3); k >= Math.max(0, end); k--) { const big = polys[k]; if (big.length < 3) continue; const [cx, cy] = mid(big), long = big.reduce((m, c) => (Math.hypot(c[0] - cx, c[1] - cy) > Math.hypot(m[0] - cx, m[1] - cy) ? c : m)); if (Math.hypot(long[0] - cx, long[1] - cy) < most) continue; const ux = (long[0] - cx) * 0.1, uy = (long[1] - cy) * 0.1; polys.splice(k, 1, cut(big, cx - ux, cy - uy, cx + ux, cy + uy), cut(big, cx + ux, cy + uy, cx - ux, cy - uy)); }
    }
    for (const [i, poly] of polys.entries()) {
      if (i % 60 === 59) await pause();
      if (poly.length < 3) continue; const [cx, cy] = mid(poly), size = Math.max(...poly.map(([a, b]) => Math.hypot(a - cx, b - cy))) * 1.6, d = far(cx, cy), hit = hits.reduce((a, b) => (Math.abs(b - cx) < Math.abs(a - cx) ? b : a)), side = clamp((cx - hit) / (W * 0.07), -1, 1), low = clamp(1 + cy / (H * 0.42)), wide = (cx / W - 0.5) * 2;
      // most pieces are thrown up with the letters, some are shoved aside and come down past the reader
      const drop = rnd() < 0.3, vx = side * (0.1 + rnd() * 0.22) + wide * (0.16 + rnd() * 0.34), vy = drop ? -0.1 - rnd() * 0.5 : -0.42 - rnd() * 0.95 - low * 0.35, vz = ((drop ? 0.3 : 0.06) + rnd() * 0.5 * (0.35 + low)) * clamp(1.25 - size / (H * 0.42), 0.2, 1), om = (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 3.4) * (0.5 + low * 0.7), ax = 0.5 + rnd(), ay = (rnd() - 0.5) * 1.5, az = (rnd() - 0.5) * 1.3, wait = d * 0.07 + rnd() * 0.02;
      // where the piece is after s seconds: -1 over the top, 1 in the picture, 0 out of it on any other side or past the reader
      const at = (s: number) => { const q = Math.max(0, s - wait), w = 1 - (0.08 + vz * q) / 1.35, r = (size / 1.6) * 1.15 / w, x = (cx + vx * H * q - W / 2) / w + W / 2, y = (cy + H * (0.58 - 0.74 + vy * q + 0.62 * q * q)) / w + H * 0.74; return w < 0.03 || x + r < 0 || x - r > W || y - r > H ? 0 : y + r < 0 ? -1 : 1; };
      const stay = at(wait - vy / 1.24) < 0 ? 1 : 0; if (!stay) for (let s = 4.5; s > this.end; s -= 0.04) if (at(s) > 0) { this.end = s; break; }
      const v = (x: number, py: number, z: number, kind: number, nx: number, ny: number, nz: number, e: number) => out.push(x - cx, py - cy, z, kind, nx, ny, nz, cx, cy, stay, 0, e, far(x, py), size, wait, vx, vy, vz, om, ax, ay, az, d);
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; let nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; const dist = (a[0] - cx) * nx + (a[1] - cy) * ny; if (dist < 0) { nx = -nx; ny = -ny; }
        // some cracks gape, most are fine
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dieRaw = Math.sin(Math.round(mx) * 12.9898 + Math.round(my) * 78.233) * 43758.5453, die = dieRaw - Math.floor(dieRaw), gape = 0.22 + 1.5 * die * die, rim = Math.abs(a[1]) < 0.01 && Math.abs(b[1]) < 0.01, e = rim ? 999 : Math.abs(dist) / gape, e0 = rim ? 999 : 0, kind = rim ? 2 : 1;
        for (const z of [1, 0]) { v(cx, cy, z, z ? 0 : 3, 0, 0, z ? 1 : -1, e); v(a[0], a[1], z, z ? 0 : 3, 0, 0, z ? 1 : -1, e0); v(b[0], b[1], z, z ? 0 : 3, 0, 0, z ? 1 : -1, e0); }
        const half = (p: P2, q: P2, ep: number, eq: number) => { v(p[0], p[1], 0, kind, nx, ny, 0, ep); v(q[0], q[1], 0, kind, nx, ny, 0, eq); v(q[0], q[1], 1, kind, nx, ny, 0, eq); v(p[0], p[1], 0, kind, nx, ny, 0, ep); v(q[0], q[1], 1, kind, nx, ny, 0, eq); v(p[0], p[1], 1, kind, nx, ny, 0, ep); }; half(a, [mx, my], 0, L / 2); half([mx, my], b, L / 2, 0);
      }
    }
    const gl = this.gl, N = 23; this.count = out.length / N; gl.bindVertexArray(this.va); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufA); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); let at = 0; [4, 3, 4, 4, 4, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, N * 4, at * 4); at += n; });
    gl.bindVertexArray(this.vb); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufB); gl.bufferData(gl.ARRAY_BUFFER, this.rays.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  /** one drawing nobody sees: the driver prepares everything now and not in the middle of the scroll */
  warm() { const gl = this.gl; this.draw({ y: this.H * 0.4, crack: 0.8, t: 0.05 }); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.hold = 12; }
  /** after warm() the empty, see-through layer stays for a few frames, so the browser has mixed it into the page once */
  private hold = 0;
  /** seconds after the burst when the last piece has left the picture */
  end = 0;
  wipe() { if (this.clean || this.hold-- > 0) return; this.clean = true; this.canvas.style.visibility = "hidden"; }
  draw({ y, crack, t }: Shot) {
    const gl = this.gl, { W, H, u } = this; this.hold = 0; if (this.clean) { this.clean = false; this.canvas.style.visibility = "visible"; } gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const open = clamp((crack - 0.35) / 0.65) * (1 - clamp(t / 0.16));
    if (open > 0) { // light falls through the gaps: straight, wider towards the ground
      const r = this.rays; let k = 0; this.gaps.forEach((g, i) => { const w = W * 0.007 * open * (1 + ((i * 7) % 3) * 0.55), lean = (g / W - 0.5) * H * 0.55, end = H * 1.02, spread = 3.4 + ((i * 5) % 3), a = 0.6 * open, p = [[g - w, y, a], [g + w, y, a], [g + lean + w * spread, end, 0.02], [g - w, y, a], [g + lean + w * spread, end, 0.02], [g + lean - w * spread, end, 0.02]]; for (const q of p) { r[k++] = q[0]; r[k++] = q[1]; r[k++] = q[2]; } });
      gl.disable(gl.DEPTH_TEST); gl.useProgram(this.beam); gl.uniform2f(this.ub, W, H); gl.bindVertexArray(this.vb); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, r); gl.drawArrays(gl.TRIANGLES, 0, k / 3);
    }
    gl.enable(gl.DEPTH_TEST); gl.useProgram(this.slab); gl.uniform2f(u.uRes!, W, H); gl.uniform1f(u.uY!, y); gl.uniform1f(u.uT!, t); gl.uniform1f(u.uDeep!, H * 0.16); gl.uniform1f(u.uPress!, crack); gl.uniform1f(u.uCrack!, crack); gl.uniform1f(u.uVp!, H * 0.74); gl.uniform1f(u.uCam!, H * 1.35); gl.uniform1f(u.uDpr!, this.dpr); gl.uniform1f(u.uGape!, this.lite ? 4 : 6); gl.bindVertexArray(this.va); gl.drawArrays(gl.TRIANGLES, 0, this.count);
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}
