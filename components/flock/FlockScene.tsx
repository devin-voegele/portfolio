'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { PerfTier } from '@/components/providers/PerfProvider'
import { flock, type Spot } from './store'
import { buildAtlas, buildForm, MAX_BIRDS, PATH_COLS, PATH_ROWS, SIDE, type Atlas } from './shapes'
import { wordForm } from './words'
import { BIRD_FRAG, BIRD_VERT, QUAD_VERT, SIM_FRAG } from './shaders'
import { SKIES, type SkyName } from './sky'

/**
 * The flock. Position and velocity live in two float textures that a small
 * shader pass advances every frame (MRT ping-pong), the birds are one instanced
 * draw call that reads them. JavaScript only decides where the flock should be:
 * it follows whichever <FlockSpot> is closest to the middle of the screen.
 */

const VIEW_H = 10 // world units from top to bottom at z = 0
const FOV = 30
const CAM_Z = VIEW_H / 2 / Math.tan((FOV * Math.PI) / 360)

const hex = (h: string) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255))

const floatTex = (data: Float32Array, w: number, h: number) => {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType)
  t.needsUpdate = true
  return t
}

type P2 = [number, number]
type Tri = [P2, P2, P2]

// In flight, seen from above: x across, z forward. Body and forked tail, then one wing.
const BODY: Tri[] = [
  [[0, 0.62], [-0.09, 0.2], [0.09, 0.2]],
  [[-0.09, 0.2], [-0.05, -0.3], [0.09, 0.2]],
  [[0.09, 0.2], [-0.05, -0.3], [0.05, -0.3]],
  [[-0.05, -0.3], [-0.15, -0.74], [0.02, -0.52]],
  [[0.05, -0.3], [-0.02, -0.52], [0.15, -0.74]],
]
const WING: Tri[] = [
  [[0.04, 0.27], [0.4, 0.34], [0.04, -0.08]],
  [[0.4, 0.34], [0.44, 0.05], [0.04, -0.08]],
  [[0.4, 0.34], [0.74, 0.19], [0.44, 0.05]],
  [[0.74, 0.19], [0.72, -0.02], [0.44, 0.05]],
  [[0.74, 0.19], [1.04, -0.24], [0.72, -0.02]],
]
// Sitting, seen from the side, feet at 0,0. Same number of triangles; the last
// five are the folded wing (drawn darker) and two spares.
const SITTING: Tri[] = [
  [[0.64, 1.0], [0.42, 1.12], [0.4, 0.95]],
  [[0.28, 1.28], [0.46, 1.12], [0.4, 0.94]],
  [[0.28, 1.28], [0.4, 0.94], [0.08, 1.12]],
  [[0.08, 1.12], [0.4, 0.94], [0.45, 0.6]],
  [[0.08, 1.12], [0.45, 0.6], [-0.22, 0.66]],
  [[-0.22, 0.66], [0.45, 0.6], [0.3, 0.2]],
  [[-0.22, 0.66], [0.3, 0.2], [0, 0]],
  [[-0.22, 0.66], [0, 0], [-0.4, 0.16]],
  [[-0.4, 0.18], [-0.14, 0.04], [-0.66, -0.68]],
  [[-0.4, 0.18], [-0.66, -0.68], [-0.84, -0.6]],
  [[-0.04, 0.9], [0.2, 0.46], [-0.31, 0.42]],
  [[-0.31, 0.42], [0.2, 0.46], [-0.08, 0.14]],
  [[-0.31, 0.42], [-0.08, 0.14], [-0.68, -0.32]],
  [[0, 0.4], [0, 0.4], [0, 0.4]],
  [[0, 0.4], [0, 0.4], [0, 0.4]],
]

function birdGeometry() {
  const v: number[] = []
  const side: number[] = []
  BODY.forEach((t) => t.forEach(([x, z]) => (v.push(x, 0, z), side.push(0))))
  for (const s of [-1, 1]) WING.forEach((t) => t.forEach(([x, z]) => (v.push(x, 0, z), side.push(s))))
  const sit = SITTING.flatMap((t, i) => t.flatMap(([x, y]) => [x, y, i > 9 ? 0 : 1]))
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.setAttribute('aWing', new THREE.Float32BufferAttribute(side, 1))
  g.setAttribute('aSit', new THREE.Float32BufferAttribute(sit, 3))
  const ref = new Int32Array(MAX_BIRDS * 2)
  for (let i = 0; i < MAX_BIRDS; i++) ref.set([i % SIDE, Math.floor(i / SIDE)], i * 2)
  const attr = new THREE.InstancedBufferAttribute(ref, 2)
  attr.gpuType = THREE.IntType
  g.setAttribute('aRef', attr)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100)
  return g
}

const countFor = (tier: PerfTier, width: number) => (width < 768 ? 1600 : tier === 'full' ? MAX_BIRDS : 2700)

class Sim {
  atlas: Atlas = buildAtlas()
  count: number
  targets: THREE.WebGLRenderTarget[]
  read = 0
  geo = birdGeometry()
  quad: THREE.Mesh
  scene = new THREE.Scene()
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  u: Record<string, THREE.IUniform>
  sim: THREE.RawShaderMaterial
  birds: THREE.RawShaderMaterial
  forms = new Map<object | string, { tex: THREE.DataTexture; version: number }>()
  roam: THREE.DataTexture
  a: Spot | null = null
  b: Spot | null = null
  last = { a: null as [number, number] | null, b: null as [number, number] | null }
  prog = 1
  duration = 1.7
  roamNow = new THREE.Vector4(0, 0, 5, 2.4)
  ptr = { x: 0, y: 0, s: 0 }
  roll = 0
  scrollY = 0
  age = 0
  unit: number

  constructor(gl: THREE.WebGLRenderer, count: number, w: number, h: number) {
    this.count = count
    this.unit = this.unitFor(w)
    const type = gl.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType
    this.targets = [0, 1].map(
      () =>
        new THREE.WebGLRenderTarget(SIDE, SIDE, {
          count: 2, type, format: THREE.RGBAFormat, depthBuffer: false,
          minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
        }),
    )
    const aspect = w / h
    const pos = new Float32Array(MAX_BIRDS * 4)
    const vel = new Float32Array(MAX_BIRDS * 4)
    const rand = new Float32Array(MAX_BIRDS * 4)
    for (let i = 0; i < MAX_BIRDS; i++) {
      const [a, b, c, d] = [Math.random(), Math.random(), Math.random(), Math.random()]
      // they come in from beyond the top right corner
      pos.set([VIEW_H * aspect * 0.5 + 1.5 + a * 7, 1 + b * 5, (c - 0.5) * 5, d * 60], i * 4)
      vel.set([-6 - a * 3, -0.5, 0, 0], i * 4)
      rand.set([a, b, c, i < 2 ? 2 : d], i * 4)
    }
    this.roam = floatTex(buildForm('murmur', null, count, this.atlas, this.unit), SIDE, SIDE)
    const v2 = () => new THREE.Vector2()
    const v4 = (...n: number[]) => new THREE.Vector4(...n)
    this.u = {
      uPos: { value: floatTex(pos, SIDE, SIDE) }, uVel: { value: floatTex(vel, SIDE, SIDE) },
      uRand: { value: floatTex(rand, SIDE, SIDE) },
      uA: { value: this.roam }, uB: { value: this.roam },
      uPath: { value: floatTex(this.atlas.data, PATH_COLS, PATH_ROWS) },
      uInfo: { value: Array.from({ length: PATH_ROWS }, (_, i) => new THREE.Vector4().fromArray(this.atlas.info, i * 4)) },
      uAncA: { value: v4(0, 0, 1, 1) }, uAncB: { value: v4(0, 0, 1, 1) },
      uMoveA: { value: v2() }, uMoveB: { value: v2() },
      uT: { value: 0 }, uDt: { value: 0.016 }, uFlowT: { value: 0 }, uFlowDt: { value: 0 }, uProg: { value: 1 }, uHaste: { value: 1 },
      uRoam: { value: v4(0, 0, 5, 2.4) }, uRoamZ: { value: -4 },
      uRules: { value: new THREE.Vector3(0.5, 0.5, 0.5) },
      uPtr: { value: v4(99, 99, 0, 1.3) }, uScare: { value: v4(0, 0, 1, 0) },
      uPx: { value: VIEW_H / h }, uDim: { value: 0 }, uInk: { value: 0 }, uClear: { value: 0 }, uAlive: { value: 0 },
      uSky: { value: hex(SKIES.night) },
    }
    const base = { glslVersion: THREE.GLSL3, uniforms: this.u }
    this.sim = new THREE.RawShaderMaterial({ ...base, vertexShader: QUAD_VERT, fragmentShader: SIM_FRAG, depthTest: false, depthWrite: false })
    this.birds = new THREE.RawShaderMaterial({ ...base, vertexShader: BIRD_VERT, fragmentShader: BIRD_FRAG, side: THREE.DoubleSide })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sim)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.geo.instanceCount = count
  }

  unitFor(w: number) {
    return (w < 768 ? 10 : 13) * Math.pow(MAX_BIRDS / this.count, 0.3)
  }

  setCount(n: number, w: number) {
    this.count = n
    this.unit = this.unitFor(w)
    this.geo.instanceCount = n
    flock.version++
  }

  form(spot: Spot | null): THREE.DataTexture {
    if (!spot || spot.form === 'murmur') return this.roam
    const key = spot.fit === 'fill' ? spot.el : spot.form
    const hit = this.forms.get(key)
    const version = flock.version * 1e5 + (spot.rev ?? 0)
    if (hit && hit.version === version) return hit.tex
    const data = spot.form === 'word' ? wordForm(spot.el, this.count, this.unit) : buildForm(spot.form, spot, this.count, this.atlas, this.unit)
    if (hit) {
      ;(hit.tex.image.data as unknown as Float32Array).set(data)
      hit.tex.needsUpdate = true
      hit.version = version
      return hit.tex
    }
    const tex = floatTex(data, SIDE, SIDE)
    this.forms.set(key, { tex, version })
    return tex
  }

  pick(vh: number): Spot | null {
    let best: Spot | null = null
    let score = Infinity
    for (const s of flock.spots) {
      if (s.first) return s
      const r = s.el.getBoundingClientRect()
      const seen = Math.min(r.bottom, vh) - Math.max(r.top, 0)
      if (!r.height || seen < Math.min(r.height, vh) * 0.3) continue
      const d = Math.abs((r.top + r.bottom) / 2 - vh / 2) - (s === this.b ? vh * 0.12 : 0)
      if (d < score) {
        score = d
        best = s
      }
    }
    return best
  }

  /** px rect -> world anchor, and how far it moved since the last frame */
  anchor(spot: Spot | null, which: 'a' | 'b', w: number, h: number) {
    const anc = this.u[which === 'a' ? 'uAncA' : 'uAncB'].value as THREE.Vector4
    const move = this.u[which === 'a' ? 'uMoveA' : 'uMoveB'].value as THREE.Vector2
    if (!spot || !spot.el.isConnected) {
      move.set(0, 0)
      this.last[which] = null
      return
    }
    const r = spot.el.getBoundingClientRect()
    const k = VIEW_H / h
    const x = (r.left + r.width / 2 - w / 2) * k
    const y = (h / 2 - (r.top + r.height / 2)) * k
    const half = (Math.min(r.width, r.height) / 2) * k
    anc.set(x, y, spot.fit === 'fill' ? (r.width / 2) * k : half, spot.fit === 'fill' ? (r.height / 2) * k : half)
    const l = this.last[which]
    move.set(l ? x - l[0] : 0, l ? y - l[1] : 0)
    this.last[which] = [x, y]
  }

  step(gl: THREE.WebGLRenderer, camera: THREE.Camera, dt: number, w: number, h: number) {
    const u = this.u
    const k = VIEW_H / h
    this.age += dt

    // where to
    const next = this.pick(h)
    if (next !== this.b) {
      this.a = this.b
      this.last.a = this.last.b
      this.last.b = null
      this.b = next
      this.prog = 0
      this.duration = next?.first ? 0.7 : this.age < 1 ? 2.6 : 1.7
    }
    u.uA.value = this.form(this.a)
    u.uB.value = this.form(this.b)
    this.anchor(this.a, 'a', w, h)
    this.anchor(this.b, 'b', w, h)
    this.prog = Math.min(1.2, this.prog + dt / this.duration)
    u.uProg.value = this.prog
    u.uHaste.value = THREE.MathUtils.damp(u.uHaste.value, this.b?.first ? 1.9 : 1, 5, dt) // keep up with typing

    // scrolling makes streams run faster and the camera lean
    const y = window.scrollY
    const v = THREE.MathUtils.clamp((y - this.scrollY) / Math.max(dt, 0.004) / 1000, -6, 6) // px per ms
    this.scrollY = y
    this.roll = THREE.MathUtils.damp(this.roll, v * 0.012, 5, dt)
    const flowDt = dt * (1 + Math.min(2.5, Math.abs(v) * 0.9))

    // murmuration: fills its spot if it has one, otherwise drifts far behind the text
    const roam = u.uRoam.value as THREE.Vector4
    const free = this.b?.form === 'murmur' ? this.b.el.getBoundingClientRect() : null
    if (free) this.roamNow.set((free.left + free.width / 2 - w / 2) * k, (h / 2 - free.top - free.height / 2) * k, free.width * k * 0.34, free.height * k * 0.19)
    else this.roamNow.set(0, 0.6, (w * k) / 2 * 0.95, 2.6)
    roam.lerp(this.roamNow, 1 - Math.exp(-3 * dt))
    u.uRoamZ.value = THREE.MathUtils.damp(u.uRoamZ.value, free ? 0 : -5, 2, dt)
    u.uDim.value = THREE.MathUtils.damp(u.uDim.value, free ? 0 : 0.5, 3, dt) // only for birds that roam
    const rules = u.uRules.value as THREE.Vector3
    const live = !!free
    rules.x = THREE.MathUtils.damp(rules.x, live ? flock.rules.separation : 0.5, 4, dt)
    rules.y = THREE.MathUtils.damp(rules.y, live ? flock.rules.alignment : 0.6, 4, dt)
    rules.z = THREE.MathUtils.damp(rules.z, live ? flock.rules.cohesion : 0.5, 4, dt)

    // pointer
    const px = (flock.pointer.x - w / 2) * k
    const py = (h / 2 - flock.pointer.y) * k
    const speed = Math.hypot(px - this.ptr.x, py - this.ptr.y) / Math.max(dt, 0.004)
    this.ptr.x = px
    this.ptr.y = py
    this.ptr.s = THREE.MathUtils.damp(this.ptr.s, flock.pointer.on * (0.45 + Math.min(1.5, speed * 0.05)), 9, dt)
    ;(u.uPtr.value as THREE.Vector4).set(px, py, this.ptr.s, w < 768 ? 0.8 : 1.35)
    const sc = flock.scare
    ;(u.uScare.value as THREE.Vector4).set((sc.x - w / 2) * k, (h / 2 - sc.y) * k, Math.max(0.01, sc.radius * k), sc.power)
    sc.power = sc.power < 0.02 ? 0 : sc.power * Math.exp(-6 * dt)

    // sky
    const root = document.documentElement.dataset
    const sky = root.finding === undefined ? (root.sky as SkyName) || 'night' : 'night'
    ;(u.uSky.value as THREE.Vector3).lerp(hex(SKIES[sky] ?? SKIES.night), 1 - Math.exp(-4 * dt))
    u.uInk.value = THREE.MathUtils.damp(u.uInk.value, sky === 'violet' ? 1 : 0, 4, dt)
    // with lines drawn over the headline the flock is in front of the text (globals.css)
    u.uClear.value = THREE.MathUtils.damp(u.uClear.value, sky === 'violet' && root.lines !== undefined ? 1 : 0, 9, dt)
    u.uAlive.value = Math.min(1, u.uAlive.value + dt / 0.5)
    u.uPx.value = k

    // advance the simulation; long frames take several short steps, so birds
    // cross the screen in the same time at 20 fps as at 120
    const steps = Math.ceil(dt / (1 / 40))
    u.uDt.value = dt / steps
    u.uFlowDt.value = flowDt / steps
    const prev = gl.getRenderTarget()
    for (let i = 0; i < steps; i++) {
      u.uT.value += dt / steps
      u.uFlowT.value += flowDt / steps
      const write = 1 - this.read
      gl.setRenderTarget(this.targets[write])
      gl.render(this.scene, this.cam)
      u.uPos.value = this.targets[write].textures[0]
      u.uVel.value = this.targets[write].textures[1]
      this.read = write
      ;(u.uMoveA.value as THREE.Vector2).set(0, 0)
      ;(u.uMoveB.value as THREE.Vector2).set(0, 0)
    }
    gl.setRenderTarget(prev)

    // camera: a small sideways drift with the pointer, a lean with the scroll
    const cx = flock.pointer.on ? THREE.MathUtils.clamp(px / 9, -1, 1) * 0.45 : 0
    const cy = flock.pointer.on ? THREE.MathUtils.clamp(py / 5, -1, 1) * 0.25 : 0
    camera.position.x = THREE.MathUtils.damp(camera.position.x, cx, 2, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, cy, 2, dt)
    camera.lookAt(0, 0, 0)
    camera.rotateZ(this.roll)
  }

  dispose() {
    this.targets.forEach((t) => t.dispose())
    this.forms.forEach((f) => f.tex.dispose())
    this.geo.dispose()
    this.quad.geometry.dispose()
    this.sim.dispose()
    this.birds.dispose()
    this.roam.dispose()
  }
}

function Birds({ tier, onReady }: { tier: PerfTier; onReady: () => void }) {
  const gl = useThree((s) => s.gl)
  const setDpr = useThree((s) => s.setDpr)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const sim = useMemo(() => new Sim(gl, countFor(tier, window.innerWidth), window.innerWidth, window.innerHeight), [gl]) // eslint-disable-line react-hooks/exhaustive-deps
  const slow = useRef({ t: 0, n: 0, before: 0, count: 0, done: false })
  const frames = useRef(0)
  const mesh = useRef<THREE.Mesh>(null)
  const ready = useRef(false)

  useEffect(() => sim.setCount(countFor(tier, window.innerWidth), window.innerWidth), [tier, sim])
  useEffect(() => () => sim.dispose(), [sim])

  // Nothing is drawn until the driver has compiled the shaders on its own. Drawing right
  // away made the whole page wait for it, most of a second on somebody's first visit.
  useEffect(() => {
    let gone = false
    const go = () => {
      if (gone || !mesh.current) return
      mesh.current.visible = ready.current = true
    }
    Promise.all([gl.compileAsync(sim.scene, sim.cam), gl.compileAsync(scene, camera)]).then(go, go)
    return () => void (gone = true)
  }, [gl, sim, scene, camera])

  // letters and wires are measured from the page: sample them again when it changes
  useEffect(() => {
    let id = 0
    let width = window.innerWidth
    const again = () => {
      clearTimeout(id)
      id = window.setTimeout(() => sim.setCount(countFor(tier, window.innerWidth), window.innerWidth), 180)
    }
    // phones fire resize when the address bar hides: only the width matters
    const onResize = () => window.innerWidth !== width && ((width = window.innerWidth), again())
    document.fonts?.ready.then(again)
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(id)
      window.removeEventListener('resize', onResize)
    }
  }, [sim, tier])

  useFrame(({ camera, size }, raw) => {
    if (!ready.current) return
    const dt = Math.min(raw, 0.12)
    sim.step(gl, camera, dt, size.width, size.height)
    if (++frames.current === 3) onReady()

    // Too slow? Fly with fewer birds. If that changes nothing, the browser is
    // capping frames (battery saver), so everyone comes back.
    const s = slow.current
    if (s.done) return
    s.t += raw
    if (++s.n < 90) return
    const avg = s.t / 90
    s.t = s.n = 0
    if (s.before && avg > s.before * 0.88) {
      sim.setCount(s.count, size.width)
      s.done = true
    } else if (avg > 0.024 && sim.count > 1200) {
      s.before = avg
      s.count = sim.count
      setDpr(1)
      sim.setCount(Math.max(1200, Math.round(sim.count * 0.6)), size.width)
    } else if (s.before) s.done = true
  })

  return <mesh ref={mesh} visible={false} geometry={sim.geo} material={sim.birds} frustumCulled={false} />
}

export default function FlockScene({ tier, running, onReady }: { tier: PerfTier; running: boolean; onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={running ? 'always' : 'never'}
      camera={{ fov: FOV, position: [0, 0, CAM_Z], near: 1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }}
      // asking a shader for its errors makes the page wait for the driver, right at the start
      onCreated={({ gl }) => void (gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production')}
      style={{ pointerEvents: 'none' }}
    >
      <Birds tier={tier} onReady={onReady} />
    </Canvas>
  )
}
