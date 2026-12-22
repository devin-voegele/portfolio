/**
 * The laptop: a small three.js scene that only draws when something about it changed.
 * The screen itself is a DOM element laid exactly over the glass (see `matrix`), so
 * what is on it stays sharp and scrolls natively. 1 unit = 10 cm.
 */
import * as THREE from 'three'
import { H as PH, W as PW } from './screen'

const BODY = { w: 3.2, d: 2.2, h: 0.1 }
const SCREEN = { w: 3.02, h: (3.02 * PH) / PW, y: 0.13 }
const LID = { h: SCREEN.y + SCREEN.h + 0.09, t: 0.035 }
const TILT = THREE.MathUtils.degToRad(17) // how far the open lid leans back

export interface Pose {
  /** 0 closed, 1 open */
  lid: number
  yaw: number
  pitch: number
  /** 0 the whole laptop, 1 closer to the screen */
  near: number
}

function rounded(w: number, h: number, r: number) {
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
const slab = (w: number, h: number, r: number, depth: number, bevel: number, seg = 10) =>
  new THREE.ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: seg,
  }).translate(0, 0, bevel)

/** Rows of a Swiss keyboard: [width, label]. Every row is 14.5 keys wide. */
const ROWS: [number, string][][] = [
  [[1.5, 'esc'], ...Array.from({ length: 12 }, (_, i): [number, string] => [1, `F${i + 1}`]), [1, '']],
  [...'§1234567890\'^'].map((c): [number, string] => [1, c]).concat([[1.5, 'delete']]),
  [[1.5, 'tab'], ...[...'QWERTZUIOPÜ¨'].map((c): [number, string] => [1, c]), [1, 'enter']],
  [[1.8, 'caps'], ...[...'ASDFGHJKLÖÄ'].map((c): [number, string] => [1, c]), [1.7, '$']],
  [[2.3, 'shift'], ...[...'<YXCVBNM,.'].map((c): [number, string] => [1, c]), [2.2, 'shift']],
  [[1, 'fn'], [1, 'ctrl'], [1, 'alt'], [1.25, 'cmd'], [5, ''], [1.25, 'cmd'], [1, 'alt'], [1, '<'], [1, '^'], [1, '>']],
]

/*
 * One small shader for every surface. three's standard material would need an environment
 * map and took about a second to compile, right while somebody scrolls. This one is a dark
 * room with five soft boxes, worked out directly for the reflected ray.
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
  uniform vec3 uColor, uGlow; uniform float uMetal, uRough, uLit;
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

/** The same shape at several places, as one mesh. */
function repeat(shapes: [THREE.BufferGeometry, number, number, number][]) {
  const out = new THREE.BufferGeometry()
  for (const name of ['position', 'normal']) {
    const all = new Float32Array(shapes.reduce((n, [g]) => n + g.attributes[name].array.length, 0))
    let o = 0
    for (const [g, ...at] of shapes) {
      const from = g.attributes[name].array
      for (let i = 0; i < from.length; i++) all[o++] = from[i] + (name === 'position' ? at[i % 3] : 0)
    }
    out.setAttribute(name, new THREE.BufferAttribute(all, 3))
  }
  return out
}

/** Lets the browser paint and answer before the next piece of work. */
const breathe = () => new Promise((r) => setTimeout(r))

export async function createModel(canvas: HTMLCanvasElement, maxDpr: number) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = THREE.NeutralToneMapping
  await breathe()
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(17, 1.5, 1, 30)

  const glow = { value: new THREE.Color(0, 0, 0) }
  const surface = (hex: string, metal: number, rough: number, lit = 0) =>
    new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uColor: { value: new THREE.Color(hex) }, uMetal: { value: metal }, uRough: { value: rough }, uLit: { value: lit }, uGlow: glow },
    })
  const deck = surface('#7d7788', 1, 0.42, 0.42)
  const shell = surface('#7d7788', 1, 0.42)
  const plastic = surface('#0c0a11', 0, 0.62, 0.13)
  const well = surface('#050407', 0, 0.9, 0.05)
  const pad = surface('#8a8496', 1, 0.36, 0.46)
  const dark = surface('#08070b', 0, 0.5)
  const glass = surface('#030205', 0, 0.16)

  const laptop = new THREE.Group()
  scene.add(laptop)

  /* base */
  const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2)
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y = 0, z = 0, to: THREE.Object3D = laptop) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(0, y, z)
    to.add(o)
    return o
  }
  // geometry is baked in place, so the light above can work with plain positions
  add(flat(slab(BODY.w, BODY.d, 0.13, BODY.h, 0.014, 16)), deck)
  const top = BODY.h
  const kz = -0.38
  add(flat(new THREE.ShapeGeometry(rounded(2.82, 1.16, 0.05), 6)).translate(0, top + 0.0012, kz), well)
  add(flat(new THREE.ShapeGeometry(rounded(1.232, 0.752, 0.052), 6)).translate(0, top + 0.0012, 0.64), dark)
  add(flat(new THREE.ShapeGeometry(rounded(1.22, 0.74, 0.046), 6)).translate(0, top + 0.0022, 0.64), pad)
  add(new THREE.ShapeGeometry(rounded(0.4, 0.034, 0.016), 6).translate(0, top - 0.017, BODY.d / 2 + 0.0012), dark)

  await breathe()
  /* keys, all in one mesh */
  const unit = 2.76 / 14.5
  const row = 1.1 / 6
  const gap = 0.024
  const cap = new Map<number, THREE.BufferGeometry>()
  const keys: [THREE.BufferGeometry, number, number, number][] = []
  const print = document.createElement('canvas')
  print.width = 2048
  print.height = Math.round((2048 * 1.1) / 2.76)
  const ink = print.getContext('2d')!
  const { fontFamily } = getComputedStyle(document.body)
  const px = 2048 / 2.76
  ink.fillStyle = 'rgba(239,232,216,.62)'
  ink.textAlign = 'center'
  ink.textBaseline = 'middle'
  ROWS.forEach((r, j) => {
    let x = -2.76 / 2
    r.forEach(([w, label]) => {
      const cx = x + (w * unit) / 2
      const cz = -0.55 + row * (j + 0.5)
      if (!cap.has(w)) cap.set(w, flat(slab(w * unit - gap, row - gap, 0.026, 0.02, 0.005, 4)))
      keys.push([cap.get(w)!, cx, top + 0.0015, cz + kz])
      ink.font = `500 ${label.length > 1 ? 24 : 42}px ${fontFamily}`
      ink.fillText(label, (cx + 1.38) * px, (cz + 0.55) * px)
      x += w * unit
    })
  })
  add(repeat(keys), plastic)
  cap.forEach((g) => g.dispose())
  const letters = new THREE.CanvasTexture(print)
  letters.colorSpace = THREE.SRGBColorSpace
  letters.anisotropy = renderer.capabilities.getMaxAnisotropy()
  add(flat(new THREE.PlaneGeometry(2.76, 1.1)).translate(0, top + 0.0228, kz), new THREE.MeshBasicMaterial({ map: letters, transparent: true, depthWrite: false }))

  await breathe()
  /* hinge */
  add(new THREE.CylinderGeometry(0.034, 0.034, 2.5, 16).rotateZ(Math.PI / 2), dark, top + 0.008, -BODY.d / 2 + 0.045)

  /* lid, standing up from its pivot */
  const lid = new THREE.Group()
  lid.position.set(0, top + 0.022, -BODY.d / 2 + 0.045)
  laptop.add(lid)
  add(slab(BODY.w, LID.h, 0.13, LID.t, 0.01, 16).translate(0, LID.h / 2, -LID.t), shell, 0, 0, lid)
  add(new THREE.ShapeGeometry(rounded(BODY.w - 0.035, LID.h - 0.035, 0.115), 12).translate(0, LID.h / 2, 0.0015), glass, 0, 0, lid)
  add(new THREE.CircleGeometry(0.011, 20), surface('#1b1730', 0, 0.1), LID.h - 0.052, 0.003, lid)
  /* the V on the back */
  const blade = (pts: [number, number][], m: THREE.Material) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((24 - x) * 0.0115, (24 - y) * 0.0115)))
    add(new THREE.ShapeGeometry(s).rotateY(Math.PI).translate(0, LID.h / 2, -LID.t - 0.0015), m, 0, 0, lid)
  }
  blade([[3, 6], [14, 6], [23, 33], [17, 42]], surface('#efe8d8', 0.4, 0.4))
  blade([[45, 6], [34, 6], [25, 33], [31, 42]], surface('#7043ec', 0.2, 0.4))

  /* DOM pixels of the screen -> the glass, y down */
  const s = SCREEN.w / PW
  const onGlass = new THREE.Matrix4().set(s, 0, 0, -SCREEN.w / 2, 0, -s, 0, SCREEN.y + SCREEN.h, 0, 0, 1, 0.004, 0, 0, 0, 1)
  const port = new THREE.Matrix4()
  const m = new THREE.Matrix4()
  const look = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const at = new THREE.Vector3()
  let aspect = 1.5

  return {
    /** Compiles off the main thread where the browser can. */
    warm: () => renderer.compileAsync(scene, camera),
    resize(w: number, h: number) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr))
      renderer.setSize(w, h, false)
      aspect = w / h
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      port.set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 0, 0, 0, 0, 0, 1)
    },
    /** Colour the screen throws, 0..1 bright. */
    light(c: THREE.Color, power: number) {
      glow.value.copy(c).multiplyScalar(power)
    },
    /** Draws the pose. Returns the CSS matrix that lays the screen on the glass, or null while it faces away. */
    draw(p: Pose): string | null {
      lid.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, -TILT, p.lid)
      laptop.rotation.set(p.pitch, p.yaw, 0)
      const dist = THREE.MathUtils.lerp(9.15, 8.95, p.near)
      look.set(0, THREE.MathUtils.lerp(0.93, 0.89, p.near), 0)
      camera.position.set(0, look.y + dist * 0.22, dist)
      camera.lookAt(look)
      renderer.render(scene, camera)

      normal.set(0, 0, 1).transformDirection(lid.matrixWorld)
      at.set(0, 1, 0).applyMatrix4(lid.matrixWorld)
      if (normal.dot(at.subVectors(camera.position, at)) < 0.05) return null
      m.copy(port).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(lid.matrixWorld).multiply(onGlass)
      const e = m.elements
      e[10] = 1 // flat: the browser needs no depth here
      const w = e[15]
      return `matrix3d(${e.map((v) => (v / w).toFixed(9)).join()})`
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          ;(o.material as THREE.Material).dispose()
        }
      })
      letters.dispose()
      renderer.dispose()
    },
  }
}
export { Color } from 'three'
