import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded, toScene, tube } from './pathways'
import { dotFragment, linkFragment, linkVertex, memoryVertex } from './shaders'

const DOTS = 100
/** Share of the clock that is left for the last piece to land and settle. */
const LAST_START = 0.88

/** The same 100 places in both brains, ordered so that neighbours follow each other. */
const places = (() => {
  const random = seeded(4711), left: THREE.Vector3[] = []
  // Spread out as seen from the side, so the dots can be told apart; the gap shrinks if a try finds no room.
  for (let gap = 0.21; left.length < DOTS; gap *= 0.9995) {
    const [a, b, c] = [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1]
    if (b * b + c * c > 1) continue
    const p = toScene([-32 + a * 12, -16 + b * 72, 22 + c * 42])
    if (left.every((q) => Math.hypot(p.y - q.y, p.z - q.z) > gap)) left.push(p)
  }
  const ordered = [left.shift()!]
  while (left.length) {
    const last = ordered[ordered.length - 1]
    const nearest = left.reduce((best, p, i) => (p.distanceTo(last) < left[best].distanceTo(last) ? i : best), 0)
    ordered.push(...left.splice(nearest, 1))
  }
  return ordered
})()
/** Fixed shuffle: the first n places are the ones that stay lit. */
const shuffled = (seed: number) => {
  const random = seeded(seed)
  return places.map((_, i) => ({ i, r: random() })).sort((a, b) => a.r - b.r).map(({ i }) => i)
}

/**
 * A pictogram inside the brain: 100 pieces come in, `kept` of them stay lit. Linked pieces arrive in order, along one thread.
 * Another `seed` gives another person: as many right answers, but to other questions.
 */
export class Memory {
  readonly group = new THREE.Group()
  private dots: THREE.ShaderMaterial
  private links: THREE.ShaderMaterial | null = null

  constructor(private kept: number, linked: boolean, color: THREE.Color, seed: number) {
    const luck = shuffled(seed)
    const stays = new Set(luck.slice(0, kept)), random = seeded(kept * 31)
    const arrival = places.map((_, i) => ((linked ? i : luck[(i * 37) % DOTS]) / (DOTS - 1)) * LAST_START)
    const additive = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }
    const uniforms = () => ({ uColor: { value: color }, uClock: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 0 }, uSize: { value: 1 }, uCore: { value: 0.55 } })

    const geometry = new THREE.BufferGeometry().setFromPoints(places)
    geometry.setAttribute('aOrder', new THREE.Float32BufferAttribute(arrival, 1))
    geometry.setAttribute('aRank', new THREE.Float32BufferAttribute(places.map((_, i) => luck.indexOf(i)), 1))
    geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(places.map(random), 1))
    this.dots = new THREE.ShaderMaterial({
      vertexShader: memoryVertex, fragmentShader: dotFragment, ...additive,
      uniforms: { ...uniforms(), uSource: { value: toScene([0, 102, -14]) }, uKept: { value: kept } },
    })
    this.add(new THREE.Points(geometry, this.dots), 8)

    if (linked) {
      const lit = places.map((p, i) => ({ p, i })).filter(({ i }) => stays.has(i))
      const tubes = lit.slice(1).map(({ p, i }, k) => {
        const from = lit[k].p, bend = from.clone().lerp(p, 0.5).add(new THREE.Vector3(0, 0.05, 0))
        return tube(new THREE.QuadraticBezierCurve3(from, bend, p), 8, 0.017, 5, { seed: 0, order: arrival[i], root: 0 })
      })
      this.links = new THREE.ShaderMaterial({ vertexShader: linkVertex, fragmentShader: linkFragment, ...additive, uniforms: uniforms() })
      this.add(new THREE.Mesh(mergeGeometries(tubes), this.links), 7)
    }
    this.group.visible = false
  }

  private add(object: THREE.Object3D, order: number) {
    object.renderOrder = order
    object.frustumCulled = false
    this.group.add(object)
  }

  /** `guess` lights that many dots instead of the real number, all in place already. */
  update(state: { clock: number; time: number; opacity: number; pixelsPerUnit: number; guess: number | null }) {
    this.group.visible = state.opacity > 0.002
    if (!this.group.visible) return
    this.dots.uniforms.uKept.value = state.guess ?? this.kept
    for (const material of [this.dots, this.links]) {
      if (!material) continue
      material.uniforms.uClock.value = state.guess === null ? state.clock : 1
      material.uniforms.uTime.value = state.time
      material.uniforms.uOpacity.value = state.opacity
      material.uniforms.uSize.value = state.pixelsPerUnit
    }
  }
}
