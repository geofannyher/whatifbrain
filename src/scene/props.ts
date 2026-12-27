import * as THREE from 'three'
import { clipArt, PAGE, pageArt, SCREEN, wholeVideoArt } from './art'
import { seeded, toScene } from './pathways'
import { dotFragment, phoneFragment, phoneVertex, screenFragment, sheetFragment, sheetVertex, sparkVertex } from './shaders'

export const RING = 2.8
const DEGREES = Math.PI / 180
/** How far the screens and the book lean from the brain towards the viewer. 0 faces the brain exactly. */
const LEAN = 0.18

/** What the props need to know about one drawing pass. `edge` is bottom, top and softness of the stage, in device pixels. */
export type Pass = { time: number; opacity: number; toCamera: THREE.Vector3; edge: THREE.Vector3 }

const out = new THREE.Vector3(), along = new THREE.Vector3(), facing = new THREE.Vector3(), across = new THREE.Vector3()

/**
 * Puts an object on the ring around the brain, `angle` up from straight ahead of the face, with its long side along the ring.
 * Its front looks at the brain, as if the brain were the one watching. The slight lean keeps it readable for the visitor.
 */
function place(object: THREE.Object3D, angle: number, radius: number, toCamera: THREE.Vector3) {
  out.set(0, Math.sin(angle), Math.cos(angle))
  along.set(0, Math.cos(angle), -Math.sin(angle))
  facing.copy(toCamera).addScaledVector(along, -toCamera.dot(along)).normalize().multiplyScalar(LEAN).sub(out).normalize()
  across.crossVectors(along, facing)
  object.matrix.makeBasis(across, along, facing).setPosition(out.multiplyScalar(radius))
}

/** A place in front of the face, `angle` up from straight ahead. */
export const onRing = (angle: number, radius: number) => new THREE.Vector3(0, Math.sin(angle) * radius, Math.cos(angle) * radius)

const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, order: number) => {
  const m = new THREE.Mesh(geometry, material)
  m.renderOrder = order
  m.frustumCulled = false
  return m
}

const phone = (() => {
  const w = SCREEN.width / 2 + 0.022, h = SCREEN.height / 2 + 0.022, r = 0.092
  const outline = new THREE.Shape()
  outline.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h)
  outline.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h)
  const body = new THREE.ExtrudeGeometry(outline, { depth: 0.03, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 8 })
  return { body: body.translate(0, 0, -0.046), screen: new THREE.PlaneGeometry(SCREEN.width, SCREEN.height) }
})()

class Phone {
  readonly group = new THREE.Group()
  private body: THREE.ShaderMaterial
  readonly screen: THREE.ShaderMaterial

  constructor(map: THREE.Texture) {
    const shared = { uOpacity: { value: 0 }, uEdge: { value: new THREE.Vector3() } }
    this.body = new THREE.ShaderMaterial({ vertexShader: phoneVertex, fragmentShader: phoneFragment, transparent: true, uniforms: shared })
    this.screen = new THREE.ShaderMaterial({
      vertexShader: phoneVertex, fragmentShader: screenFragment, transparent: true,
      uniforms: { ...shared, uMap: { value: map }, uLight: { value: 1 }, uBar: { value: -1 }, uSize: { value: new THREE.Vector3(SCREEN.width, SCREEN.height, 0.075) } },
    })
    this.group.matrixAutoUpdate = false
    this.group.add(mesh(phone.body, this.body, 3), mesh(phone.screen, this.screen, 4))
  }

  show(angle: number, opacity: number, light: number, pass: Pass) {
    this.group.visible = opacity > 0.002
    if (!this.group.visible) return
    place(this.group, angle, RING, pass.toCamera)
    this.screen.uniforms.uOpacity.value = opacity
    this.screen.uniforms.uLight.value = light
    this.screen.uniforms.uEdge.value.copy(pass.edge)
  }
}

const PHONES = 6
export const STEP = 31 * DEGREES
/** Eye level: the clip being watched sits here. */
export const EYES = -9 * DEGREES
const SWIPE = { every: 1.3, takes: 0.5 }

/** A curved row of long screens in front of the face, swiped upwards again and again. */
export class Feed {
  readonly group = new THREE.Group()
  private clips = clipArt()
  private phones = Array.from({ length: PHONES }, () => new Phone(this.clips[0]))

  constructor() {
    this.group.add(...this.phones.map((p) => p.group))
  }

  update(pass: Pass) {
    this.group.visible = pass.opacity > 0.002
    if (!this.group.visible) return
    const swipes = pass.time / SWIPE.every, t = Math.min(1, ((swipes % 1) * SWIPE.every) / SWIPE.takes)
    const position = Math.floor(swipes) + 1 - (1 - t) ** 3
    this.phones.forEach((p, i) => {
      // Each phone shows every sixth clip. It moves to the bottom, with a new clip, once it has left at the top.
      const clip = i + PHONES * Math.round((position - 0.5 - i) / PHONES), slot = position - clip
      const angle = EYES + slot * STEP, away = Math.abs(slot - 0.5) * 31
      p.screen.uniforms.uMap.value = this.clips[((clip % this.clips.length) + this.clips.length) % this.clips.length]
      const watched = 1 - THREE.MathUtils.smoothstep(Math.abs(slot), 0.15, 0.85)
      p.show(angle, pass.opacity * (1 - THREE.MathUtils.smoothstep(away, 58, 84)), 0.6 + 0.4 * watched, pass)
    })
  }
}

/** One screen that keeps playing the same video. */
export class LongVideo {
  readonly group = new THREE.Group()
  private phone = new Phone(wholeVideoArt())

  constructor() {
    this.group.add(this.phone.group)
  }

  update(pass: Pass, watched: number) {
    this.group.visible = pass.opacity > 0.002
    this.phone.screen.uniforms.uBar.value = watched
    this.phone.show(EYES, pass.opacity, 1, pass)
  }
}

/** Angle at the spine and bend towards the outer edge, for a sheet lying on the right. The left side mirrors it. */
const REST = { base: 0.5, bend: -0.65 }
const TURN = { every: 2.4, takes: 2 }
export const BOOK = { angle: -21 * DEGREES, radius: 3 }
const UNDER = 4

/** An open book held in front of the face. A page turns over, again and again. */
export class Book {
  readonly group = new THREE.Group()
  private pages = pageArt()
  private holder = new THREE.Group()
  private opacity = { value: 0 }
  private edge = { value: new THREE.Vector3() }
  private left = this.sheet(Math.PI - REST.base, -REST.bend)
  private right = this.sheet(REST.base, REST.bend)
  private turning = this.sheet(REST.base, REST.bend)

  constructor() {
    this.holder.matrixAutoUpdate = false
    this.group.add(this.holder)
    for (const [base, bend] of [[REST.base, REST.bend], [Math.PI - REST.base, -REST.bend]]) {
      for (let i = 1; i <= UNDER; i++) {
        const u = this.sheet(base, bend).uniforms
        u.uLift.value = -0.014 * i
        u.uSheet.value.x += 0.006 * i
        u.uPlain.value = 1
        u.uTint.value.set(i % 2 ? '#d8c9a4' : '#efe2c0')
      }
      const cover = this.sheet(base < 1 ? 0.1 : Math.PI - 0.1, 0).uniforms
      cover.uLift.value = -0.045
      cover.uSheet.value.set(PAGE.width + 0.05, PAGE.height + 0.06)
      cover.uPlain.value = 1
      cover.uTint.value.set('#9a5524')
    }
  }

  private sheet(base: number, bend: number) {
    const material = new THREE.ShaderMaterial({
      vertexShader: sheetVertex, fragmentShader: sheetFragment, transparent: true, side: THREE.DoubleSide,
      uniforms: {
        uBase: { value: base }, uBend: { value: bend }, uLift: { value: 0 }, uSheet: { value: new THREE.Vector2(PAGE.width, PAGE.height) },
        uFront: { value: this.pages[0] }, uBack: { value: this.pages[0] }, uTint: { value: new THREE.Color('#fff3dc') }, uPlain: { value: 0 },
        uOpacity: this.opacity, uEdge: this.edge,
      },
    })
    this.holder.add(mesh(new THREE.PlaneGeometry(1, 1, 28, 1), material, 3))
    return material
  }

  update(pass: Pass) {
    this.group.visible = pass.opacity > 0.002
    if (!this.group.visible) return
    this.opacity.value = pass.opacity
    this.edge.value.copy(pass.edge)
    place(this.holder, BOOK.angle, BOOK.radius, pass.toCamera)

    // Starts part-way, so the still picture for reduced motion also shows a page in the air.
    const turns = pass.time / TURN.every + 0.36, count = Math.floor(turns)
    const t = Math.min(1, ((turns % 1) * TURN.every) / TURN.takes), eased = t * t * (3 - 2 * t)
    // The outer edge is picked up first and the spine follows.
    const lead = 1.15 * 6.75 * t * (1 - t) ** 2
    this.turning.uniforms.uBase.value = THREE.MathUtils.lerp(REST.base, Math.PI - REST.base, eased)
    this.turning.uniforms.uBend.value = THREE.MathUtils.lerp(REST.bend, -REST.bend, eased) + lead
    this.turning.uniforms.uLift.value = 0.004
    const page = (n: number) => this.pages[n % this.pages.length]
    this.left.uniforms.uBack.value = page(count * 2)
    this.turning.uniforms.uFront.value = page(count * 2 + 1)
    this.turning.uniforms.uBack.value = page(count * 2 + 2)
    this.right.uniforms.uFront.value = page(count * 2 + 3)
  }
}

const RAYS = 44

/** Light going from the page or the screen into the eyes and on to the visual cortex at the back, where step 1 of both stories starts. */
export class Sight {
  readonly group = new THREE.Group()
  private material: THREE.ShaderMaterial

  constructor(color: THREE.Color, from: 'screen' | 'book') {
    const random = seeded(from === 'book' ? 71 : 29), wide = from === 'book' ? PAGE.width * 1.7 : SCREEN.width * 0.8, tall = from === 'book' ? PAGE.height * 0.7 : SCREEN.height * 0.7
    const { angle, radius } = from === 'book' ? BOOK : { angle: EYES, radius: RING }
    const points: number[][] = [[], [], [], []], seeds: number[] = []
    for (let i = 0; i < RAYS; i++) {
      const side = i % 2 ? 1 : -1, up = (random() - 0.5) * tall
      const start = new THREE.Vector3((random() - 0.5) * wide, Math.sin(angle) * radius + Math.cos(angle) * up, Math.cos(angle) * radius - Math.sin(angle) * up)
      // The two middle points pull the curve through the eye and along the underside of the brain.
      const path = [start, toScene([side * 34, 70, -52]), toScene([side * 26, -30, -22]), toScene([side * (12 + random() * 14), -92, -6 + random() * 12])]
      path.forEach((p, k) => points[k].push(p.x, p.y, p.z))
      seeds.push(random())
    }
    const geometry = new THREE.BufferGeometry()
    ;['position', 'aP1', 'aP2', 'aP3'].forEach((name, k) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(points[k], 3)))
    geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1))
    geometry.setAttribute('aOrder', new THREE.Float32BufferAttribute(new Array(RAYS).fill(0), 1))
    this.material = new THREE.ShaderMaterial({
      vertexShader: sparkVertex, fragmentShader: dotFragment, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: color }, uOpacity: { value: 0 }, uCore: { value: 0.5 }, uSize: { value: 1 },
        uTime: { value: 0 }, uTempo: { value: 0.42 }, uReveal: { value: 1 }, uGrowth: { value: 1 },
      },
    })
    const dots = new THREE.Points(geometry, this.material)
    dots.renderOrder = 6
    dots.frustumCulled = false
    this.group.add(dots)
  }

  update(time: number, opacity: number, pixelsPerUnit: number) {
    this.group.visible = opacity > 0.002
    this.material.uniforms.uTime.value = time
    this.material.uniforms.uOpacity.value = opacity
    this.material.uniforms.uSize.value = pixelsPerUnit * 0.055
  }
}
