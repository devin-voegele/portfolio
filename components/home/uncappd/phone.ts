/**
 * The phone, for small screens: it turns round as you scroll to it. Same idea as the
 * laptop, only that UNCAPPD's own mobile layout is on the glass. 1 unit = 100 px of screen.
 */
import * as THREE from 'three'
import { blades, polished, rounded, settle, slab, studio, type Model } from './kit'
import { clamp, lerp, smooth, quiet } from './maths'
import { mobile, STATUS } from './sites'

const SCREEN = { w: mobile.W / 100, h: (mobile.H + STATUS) / 100, r: 0.5 }
const EDGE = 0.13
const BODY = { w: SCREEN.w + EDGE * 2, h: SCREEN.h + EDGE * 2, r: SCREEN.r + EDGE, t: 0.46 }
const FOV = 24
const AWAY = -2.55 // turned away, at three quarters
const REST = -0.24

export async function createModel(canvas: HTMLCanvasElement, maxDpr: number): Promise<Model> {
  const { renderer, scene, camera, surface, overlay, ...rest } = await studio(canvas, maxDpr, FOV, 1.5)
  const rail = surface('#7d7788', 1, 0.34)
  const back = surface('#2a234a', 0.35, 0.4)
  const bump = surface('#332b58', 0.35, 0.28)
  const black = surface('#030205', 0, 0.12)
  const lens = surface('#0b0914', 0.3, 0.05)

  const phone = new THREE.Group()
  scene.add(phone)
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(x, y, z)
    phone.add(o)
  }
  const front = BODY.t / 2

  add(polished(BODY.w, BODY.h, BODY.r, BODY.t, 0.1, 14, 5), rail, 0, 0, -front)
  await quiet()
  add(new THREE.ShapeGeometry(rounded(BODY.w - 0.1, BODY.h - 0.1, BODY.r - 0.05), 14), black, 0, 0, front + 0.002)
  add(new THREE.ShapeGeometry(rounded(BODY.w - 0.12, BODY.h - 0.12, BODY.r - 0.06), 14).rotateY(Math.PI), back, 0, 0, -front - 0.002)

  /* camera, top left as seen from behind */
  const cx = BODY.w / 2 - 1.02
  const cy = BODY.h / 2 - 1.42
  add(polished(1.24, 2.1, 0.6, 0.12, 0.04, 14), bump, cx, cy, -front - 0.115)
  for (const y of [0.45, -0.45]) {
    add(new THREE.RingGeometry(0.33, 0.4, 40).rotateY(Math.PI), rail, cx, cy + y, -front - 0.119)
    add(new THREE.CircleGeometry(0.33, 40).rotateY(Math.PI), lens, cx, cy + y, -front - 0.119)
    add(new THREE.CircleGeometry(0.13, 28).rotateY(Math.PI), black, cx, cy + y, -front - 0.121)
  }

  await quiet()
  /* buttons */
  const button = (h: number) => slab(0.17, h, 0.08, 0.09, 0.02, 6).rotateY(Math.PI / 2)
  add(button(0.98), rail, BODY.w / 2 - 0.045, 1.5)
  for (const y of [2.05, 1.2]) add(button(0.62), rail, -BODY.w / 2 - 0.045, y)

  /* the V on the back */
  const [left, right] = blades(1.5)
  add(left, surface('#efe8d8', 0.4, 0.4), 0, 0, -front - 0.004)
  add(right, surface('#7043ec', 0.2, 0.4), 0, 0, -front - 0.004)

  /* DOM pixels of the screen -> the glass, y down */
  const s = 1 / 100
  const onGlass = new THREE.Matrix4().set(s, 0, 0, -SCREEN.w / 2, 0, -s, 0, SCREEN.h / 2, 0, 0, 1, front + 0.004, 0, 0, 0, 1)

  const pose = { turn: 0, yaw: AWAY, pitch: 0, near: 0 }
  let aspect = 0.66
  let drawn = ''

  return {
    ...rest,
    resize(w, h) {
      rest.resize(w, h)
      aspect = w / h
      drawn = ''
    },
    move({ open, held, tx, ty }, dt) {
      pose.turn = settle(pose.turn, held ? 1 : smooth(open), 9, dt)
      pose.yaw = lerp(AWAY, held ? 0 : REST + tx * 0.14, pose.turn)
      pose.near = settle(pose.near, held ? 1 : 0, 7, dt)
      pose.yaw = lerp(pose.yaw, 0, pose.near * pose.turn)
      pose.pitch = settle(pose.pitch, held ? 0 : ty * 0.06, 5, dt)
      return pose.turn
    },
    draw() {
      const power = clamp((pose.turn - 0.72) / 0.2)
      const key = [pose.turn, pose.yaw, pose.pitch, pose.near].map((v) => v.toFixed(4)).join()
      if (key === drawn) return null
      drawn = key
      const swing = Math.sin(pose.turn * Math.PI)
      phone.rotation.set(pose.pitch + swing * 0.08, pose.yaw, lerp(0.2, 0, pose.turn) - swing * 0.06)
      // far enough for the whole phone, and a step back while its edge comes round
      const tall = lerp(BODY.h + 0.62, BODY.h + 0.2, pose.near)
      const wide = lerp(BODY.w + 0.9, BODY.w + 0.24, pose.near)
      const dist = Math.max(tall, wide / aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)) + front + swing * 2.6
      camera.position.set(0, 0, dist)
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
      return { css: overlay(phone, onGlass), power, yaw: pose.yaw }
    },
  }
}
