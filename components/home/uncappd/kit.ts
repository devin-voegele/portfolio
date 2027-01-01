/** What the laptop and the phone share: one small shader, rounded slabs, and the maths that lays a DOM element on glass. */
import * as THREE from 'three'
import { clamp, damp, quiet } from './maths'

export interface Goal {
  /** 0 closed or turned away, 1 open */
  open: number
  /** somebody took it: face them */
  held: boolean
  /** pointer over the stage, -1..1 */
  tx: number
  ty: number
}
export interface Shown {
  /** CSS matrix that lays the screen on the glass, or null while it faces away */
  css: string | null
  /** how bright the screen is, 0..1 */
  power: number
  /** how far it is turned, for the reflection */
  yaw: number
}
export interface Model {
  /** Compiles off the main thread where the browser can. */
  warm(): Promise<unknown>
  resize(w: number, h: number): void
  /** Moves towards the goal and says how open it is now. */
  move(to: Goal, dt: number): number
  /** Draws, but only if something changed. */
  draw(tone: THREE.Color): Shown | null
  /** Resolves once the graphics process has worked off everything asked of it so far. */
  idle(): Promise<void>
  dispose(): void
}

/** Chases a value and arrives, so the drawing can stop. */
export const settle = (a: number, b: number, k: number, dt: number) => {
  const v = damp(a, b, k, dt)
  return Math.abs(b - v) < 0.0004 ? b : v
}

export function rounded(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = w / 2
  const y = h / 2
  s.moveTo(-x + r, -y).lineTo(x - r, -y)
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x, y - r)
  s.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  s.lineTo(-x + r, y)
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + r)
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}
export const slab = (w: number, h: number, r: number, depth: number, bevel: number, seg = 10, round = 3) =>
  new THREE.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: round, curveSegments: seg,
  }).translate(0, 0, bevel)

/** A slab whose round edges reflect in one sweep instead of in facets: the normals follow from its shape. */
export function polished(...[w, h, r, depth, bevel, seg, round]: Parameters<typeof slab>) {
  const g = slab(w, h, r, depth, bevel, seg, round)
  const [p, n] = [g.attributes.position, g.attributes.normal]
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const dx = x - clamp(x, r - w / 2, w / 2 - r)
    const dy = y - clamp(y, r - h / 2, h / 2 - r)
    const nz = clamp((z - clamp(z, bevel, depth - bevel)) / bevel, -1, 1)
    const side = Math.sqrt(1 - nz * nz) / (Math.hypot(dx, dy) || 1)
    n.setXYZ(i, dx * side, dy * side, nz)
  }
  return g
}

/** The logo's two blades, facing backwards, for the back of a device. `size` is the width of the V. */
export function blades(size: number): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const k = size / 42
  const blade = (pts: [number, number][]) =>
    new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - 24) * k, (24 - y) * k)))).rotateY(Math.PI)
  return [blade([[3, 6], [14, 6], [23, 33], [17, 42]]), blade([[45, 6], [34, 6], [25, 33], [31, 42]])]
}

/*
 * One small shader for every surface. three's standard material would need an environment
 * map and took about a second to compile, right while somebody scrolls. This one is a dark
 * room with five soft boxes, worked out directly for the reflected ray. The phone gets two
 * more behind it, so its edges stay visible when it faces you.
 */
const VERT = /* glsl */ `
  varying vec3 vAt, vPos, vN; varying float vUp;
  void main() {
    vAt = position; vUp = normal.y;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPos = w.xyz; vN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const FRAG = /* glsl */ `
  uniform vec3 uColor, uGlow; uniform float uMetal, uRough, uLit, uRim;
  varying vec3 vAt, vPos, vN; varying float vUp;
  // a soft box at p, half as wide and high as s, its edge blurred by the roughness
  float lamp(vec3 r, vec3 p, vec2 s) {
    vec3 d = normalize(p), x = normalize(cross(abs(d.y) > 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), d)), y = cross(d, x);
    float z = dot(r, d); vec2 q = abs(vec2(dot(r, x), dot(r, y))) * length(p) / max(z, 0.05);
    float e = 0.35 + uRough * 5.0;
    vec2 k = 1.0 - smoothstep(s - e, s + e, q);
    return z > 0.0 ? k.x * k.y : 0.0;
  }
  vec3 room(vec3 r) {
    const vec3 white = vec3(0.90, 0.86, 0.77), cool = vec3(0.70, 0.65, 0.76), violet = vec3(0.39, 0.26, 0.96);
    return white * 5.5 * lamp(r, vec3(0.0, 6.0, -2.0), vec2(4.0, 1.2))
         + cool * 0.95 * lamp(r, vec3(1.2, 1.6, -7.0), vec2(3.4, 1.4))
         + cool * 0.85 * lamp(r, vec3(2.0, -0.5, 8.0), vec2(6.0, 3.5))
         + violet * 2.6 * lamp(r, vec3(-6.0, 1.6, 1.0), vec2(0.8, 3.0))
         + white * 1.8 * lamp(r, vec3(6.0, 2.2, 1.5), vec2(0.8, 3.0))
         + white * uRim * lamp(r, vec3(4.6, 0.6, -7.0), vec2(1.7, 3.6))
         + violet * 1.6 * uRim * lamp(r, vec3(-4.6, 0.0, -7.0), vec2(1.7, 4.0))
         + cool * 0.02;
  }
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(cameraPosition - vPos);
    float f = pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 f0 = mix(vec3(0.04), uColor, uMetal);
    vec3 c = room(reflect(-v, n)) * (f0 + (1.0 - f0) * f * (1.0 - uRough));
    c += uColor * (1.0 - uMetal) * mix(0.12, 0.95, n.y * 0.5 + 0.5);
    // the screen lights the deck: strongest at the hinge, only on faces that look up
    float far = vAt.z + 1.1;
    c += uGlow * uLit * smoothstep(0.2, 1.0, vUp) * (1.0 - smoothstep(1.1, 1.75, abs(vAt.x))) * exp(-far * 1.25);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** Renderer, scene and camera for one device, with the DOM overlay worked out. */
export async function studio(canvas: HTMLCanvasElement, maxDpr: number, fov: number, rim = 0) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production' // it would make the page wait
  await quiet()
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(fov, 1.5, 1, 60)
  const glow = { value: new THREE.Color(0, 0, 0) }
  const port = new THREE.Matrix4()
  const m = new THREE.Matrix4()
  const normal = new THREE.Vector3()
  const at = new THREE.Vector3()

  return {
    renderer,
    scene,
    camera,
    glow,
    surface: (hex: string, metal: number, rough: number, lit = 0) =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { uColor: { value: new THREE.Color(hex) }, uMetal: { value: metal }, uRough: { value: rough }, uLit: { value: lit }, uRim: { value: rim }, uGlow: glow },
      }),
    warm: () => renderer.compileAsync(scene, camera),
    idle() {
      const gl = renderer.getContext() as WebGL2RenderingContext
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
      return new Promise<void>((done) => {
        const look = () => {
          if (sync && !gl.isContextLost() && gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return void setTimeout(look, 40)
          gl.deleteSync(sync)
          done()
        }
        look()
      })
    },
    resize(w: number, h: number) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      port.set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 0, 0, 0, 0, 0, 1)
    },
    /** `onGlass` turns the screen's DOM pixels into the space of `o`, whose front looks along z. */
    overlay(o: THREE.Object3D, onGlass: THREE.Matrix4): string | null {
      normal.set(0, 0, 1).transformDirection(o.matrixWorld)
      at.set(0, 1, 0).applyMatrix4(o.matrixWorld)
      if (normal.dot(at.subVectors(camera.position, at).normalize()) < 0.006) return null
      m.copy(port).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(o.matrixWorld).multiply(onGlass)
      const e = m.elements
      e[10] = 1 // flat: the browser needs no depth here
      const w = e[15]
      return `matrix3d(${e.map((v) => (v / w).toFixed(9)).join()})`
    },
    dispose() {
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        const mat = o.material as THREE.Material & { map?: THREE.Texture }
        mat.map?.dispose()
        mat.dispose()
      })
      renderer.dispose()
    },
  }
}
export { Color } from 'three'
