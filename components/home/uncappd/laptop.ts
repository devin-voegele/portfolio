/**
 * The laptop: a small three.js scene that only draws when something about it changed.
 * The screen itself is a DOM element laid exactly over the glass (see `overlay`), so
 * what is on it stays sharp and scrolls natively. 1 unit = 10 cm.
 */
import * as THREE from 'three'
import { blades, rounded, settle, slab, studio, type Model } from './kit'
import { clamp, lerp, smooth, quiet } from './maths'
import { desktop } from './sites'

const BODY = { w: 3.2, d: 2.2, h: 0.1 }
const SCREEN = { w: 3.02, h: (3.02 * desktop.H) / desktop.W, y: 0.13 }
const LID = { h: SCREEN.y + SCREEN.h + 0.09, t: 0.035 }
const TILT = THREE.MathUtils.degToRad(17) // how far the open lid leans back

/** Rows of a Swiss keyboard: [width, label]. Every row is 14.5 keys wide. */
const ROWS: [number, string][][] = [
  [[1.5, 'esc'], ...Array.from({ length: 12 }, (_, i): [number, string] => [1, `F${i + 1}`]), [1, '']],
  [...'§1234567890\'^'].map((c): [number, string] => [1, c]).concat([[1.5, 'delete']]),
  [[1.5, 'tab'], ...[...'QWERTZUIOPÜ¨'].map((c): [number, string] => [1, c]), [1, 'enter']],
  [[1.8, 'caps'], ...[...'ASDFGHJKLÖÄ'].map((c): [number, string] => [1, c]), [1.7, '$']],
  [[2.3, 'shift'], ...[...'<YXCVBNM,.'].map((c): [number, string] => [1, c]), [2.2, 'shift']],
  [[1, 'fn'], [1, 'ctrl'], [1, 'alt'], [1.25, 'cmd'], [5, ''], [1.25, 'cmd'], [1, 'alt'], [1, '<'], [1, '^'], [1, '>']],
]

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

export async function createModel(canvas: HTMLCanvasElement, maxDpr: number): Promise<Model> {
  const { renderer, scene, camera, glow, surface, overlay, ...rest } = await studio(canvas, maxDpr, 17)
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

  await quiet()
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

  await quiet()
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
  const [left, right] = blades(0.483)
  for (const g of [left, right]) g.translate(0, LID.h / 2, -LID.t - 0.0015)
  add(left, surface('#efe8d8', 0.4, 0.4), 0, 0, lid)
  add(right, surface('#7043ec', 0.2, 0.4), 0, 0, lid)

  /* DOM pixels of the screen -> the glass, y down */
  const s = SCREEN.w / desktop.W
  const onGlass = new THREE.Matrix4().set(s, 0, 0, -SCREEN.w / 2, 0, -s, 0, SCREEN.y + SCREEN.h, 0, 0, 1, 0.004, 0, 0, 0, 1)
  const pose = { lid: 0, yaw: -0.5, pitch: 0, near: 0 }
  let drawn = ''

  return {
    ...rest,
    resize(w, h) {
      rest.resize(w, h)
      drawn = ''
    },
    move({ open, held, tx, ty }, dt) {
      pose.lid = settle(pose.lid, held ? 1 : smooth(open), 9, dt)
      pose.yaw = settle(pose.yaw, held ? tx * 0.05 : -0.5 + open * 0.3 + tx * 0.16, held ? 6 : 5, dt)
      pose.pitch = settle(pose.pitch, ty * (held ? 0.02 : 0.05), 5, dt)
      pose.near = settle(pose.near, held ? 1 : 0, 6, dt)
      return pose.lid
    },
    draw(tone) {
      const power = clamp((pose.lid - 0.3) / 0.6)
      const key = [pose.lid, pose.yaw, pose.pitch, pose.near, tone.r + tone.g + tone.b, power].map((v) => v.toFixed(4)).join()
      if (key === drawn) return null
      drawn = key
      glow.value.copy(tone).multiplyScalar(power)
      lid.rotation.x = lerp(Math.PI / 2, -TILT, pose.lid)
      laptop.rotation.set(pose.pitch, pose.yaw, 0)
      const dist = lerp(9.15, 8.95, pose.near)
      const y = lerp(0.93, 0.89, pose.near)
      camera.position.set(0, y + dist * 0.22, dist)
      camera.lookAt(0, y, 0)
      renderer.render(scene, camera)
      return { css: overlay(lid, onGlass), power, yaw: pose.yaw }
    },
  }
}
