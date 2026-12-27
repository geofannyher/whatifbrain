import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Focus, Story } from '../content'
import { budVertex, dotFragment, fibreFragment, fibreVertex, glowVertex, sparkVertex } from './shaders'

const STRANDS = 20
const TWIGS_PER_STRAND = 3
const SPARKS_PER_STRAND = 2

/** MNI millimetres to scene units. The offset is an estimate from landmarks on the BodyParts3D brain, not a registration. */
export function toScene([x, y, z]: Focus['at']) {
  return new THREE.Vector3(-x / 50, (z + 1559 - 1565) / 50, (y + 112 - 91) / 50)
}

export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

/** `order` is the growth level at which a strand or twig appears; `root` is where a twig leaves its strand. */
export function tube(curve: THREE.Curve<THREE.Vector3>, segments: number, radius: number, sides: number, values: { seed: number; order: number; root: number }) {
  const geometry = new THREE.TubeGeometry(curve, segments, radius, sides)
  const count = geometry.attributes.position.count
  const fill = (name: string, value: number) => geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count).fill(value), 1))
  fill('aRadius', radius)
  fill('aSeed', values.seed)
  fill('aOrder', values.order)
  fill('aRoot', values.root)
  return geometry
}

/** Fibre bundles, twigs, travelling sparks and focus glows of one story. */
export class Pathways {
  readonly group = new THREE.Group()
  readonly centers: THREE.Vector3[]
  readonly gains: number[]
  private bundles: { fibre: THREE.ShaderMaterial; spark: THREE.ShaderMaterial; bud: THREE.ShaderMaterial }[] = []
  private glow: THREE.ShaderMaterial
  private glowGain: THREE.BufferAttribute

  constructor(readonly story: Story, color: THREE.Color) {
    this.centers = story.foci.map((f) => toScene(f.at))
    this.gains = story.foci.map(() => 0)
    const random = seeded(story.foci.length * 977 + 13)
    const jitter = (s: number) => new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(s)
    const additive = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }

    for (const path of story.paths) {
      const a = this.centers[path.from], b = this.centers[path.to], length = a.distanceTo(b)
      const mid = a.clone().add(b).multiplyScalar(0.5)
      const out = mid.clone().setY(mid.y + 0.45).normalize().multiplyScalar(path.bulge * length * 1.6)
      const tubes: THREE.BufferGeometry[] = []
      const points: number[][] = [[], [], [], []], seeds: number[] = [], sparkOrders: number[] = []
      const buds: number[] = [], budOrders: number[] = [], budRoots: number[] = []

      for (let i = 0; i < STRANDS; i++) {
        const order = (i / STRANDS) * 0.9, spread = 0.12 + length * 0.1 + order * 0.1
        const curve = new THREE.CubicBezierCurve3(
          a.clone().add(jitter(0.08)), a.clone().lerp(b, 0.3).add(out).add(jitter(spread)),
          a.clone().lerp(b, 0.7).add(out).add(jitter(spread)), b.clone().add(jitter(0.08)),
        )
        tubes.push(tube(curve, 32, 0.0045 + random() * 0.004, 5, { seed: random(), order, root: -1 }))
        for (let s = 0; s < SPARKS_PER_STRAND; s++) {
          ;[curve.v0, curve.v1, curve.v2, curve.v3].forEach((v, k) => points[k].push(v.x, v.y, v.z))
          seeds.push(random())
          sparkOrders.push(order)
        }
        for (let t = 0; t < TWIGS_PER_STRAND; t++) {
          const root = 0.15 + random() * 0.7, start = curve.getPoint(root), along = curve.getTangent(root)
          const reach = 0.07 + random() * 0.13
          const tip = start.clone().addScaledVector(along, reach * 0.7).add(jitter(2).normalize().multiplyScalar(reach))
          const bend = start.clone().addScaledVector(along, reach * 0.6)
          const twigOrder = Math.max(order, 0.3 + random() * 0.6)
          tubes.push(tube(new THREE.QuadraticBezierCurve3(start, bend, tip), 6, 0.0038, 4, { seed: random(), order: twigOrder, root }))
          buds.push(tip.x, tip.y, tip.z)
          budOrders.push(twigOrder)
          budRoots.push(root)
        }
      }

      const make = (vertexShader: string, fragmentShader: string, extra: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
        vertexShader, fragmentShader, ...additive,
        uniforms: { uColor: { value: color }, uTime: { value: 0 }, uReveal: { value: 0 }, uTempo: { value: story.tempo }, uOpacity: { value: 1 }, uGrowth: { value: 0.5 }, ...extra },
      })
      const cloud = (attributes: Record<string, [number[], number]>) => {
        const geometry = new THREE.BufferGeometry()
        Object.entries(attributes).forEach(([name, [data, size]]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, size)))
        return geometry
      }
      const fibre = make(fibreVertex, fibreFragment, {})
      const spark = make(sparkVertex, dotFragment, { uSize: { value: 1 }, uCore: { value: 0.35 } })
      const bud = make(budVertex, dotFragment, { uSize: { value: 1 }, uCore: { value: 0.5 } })
      this.add(new THREE.Mesh(mergeGeometries(tubes), fibre), 5)
      this.add(new THREE.Points(cloud({ position: [points[0], 3], aP1: [points[1], 3], aP2: [points[2], 3], aP3: [points[3], 3], aSeed: [seeds, 1], aOrder: [sparkOrders, 1] }), spark), 6)
      this.add(new THREE.Points(cloud({ position: [buds, 3], aOrder: [budOrders, 1], aRoot: [budRoots, 1] }), bud), 6)
      this.bundles.push({ fibre, spark, bud })
    }

    const glowGeometry = new THREE.BufferGeometry().setFromPoints(this.centers)
    glowGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(story.foci.map((f) => 0.28 + f.radius / 28), 1))
    this.glowGain = new THREE.Float32BufferAttribute(this.gains, 1)
    glowGeometry.setAttribute('aGain', this.glowGain)
    this.glow = new THREE.ShaderMaterial({
      vertexShader: glowVertex, fragmentShader: dotFragment, ...additive,
      uniforms: { uColor: { value: color }, uOpacity: { value: 0.75 }, uSize: { value: 1 }, uCore: { value: 0.12 } },
    })
    this.add(new THREE.Points(glowGeometry, this.glow), 4)
    this.group.visible = false
  }

  private add(object: THREE.Object3D, order: number) {
    object.renderOrder = order
    object.frustumCulled = false
    this.group.add(object)
  }

  reveal(index: number) {
    return this.bundles[index].fibre.uniforms.uReveal as { value: number }
  }

  revealAll() {
    this.bundles.forEach((_, i) => (this.reveal(i).value = 1))
    this.gains.fill(1)
  }

  update(state: { time: number; pixelsPerUnit: number; opacity: number; growth: number; glow: number }) {
    this.group.visible = state.opacity > 0.002
    if (!this.group.visible) return
    for (const { fibre, spark, bud } of this.bundles) {
      for (const { uniforms } of [fibre, spark, bud]) {
        uniforms.uTime.value = state.time
        uniforms.uOpacity.value = state.opacity
        uniforms.uGrowth.value = state.growth
        uniforms.uReveal.value = fibre.uniforms.uReveal.value
      }
      spark.uniforms.uSize.value = state.pixelsPerUnit * 0.07
      bud.uniforms.uSize.value = state.pixelsPerUnit * 0.05
    }
    this.glow.uniforms.uSize.value = state.pixelsPerUnit
    this.glow.uniforms.uOpacity.value = 0.75 * state.opacity * state.glow
    this.gains.forEach((g, i) => {
      if (this.glowGain.getX(i) === g) return
      this.glowGain.setX(i, g)
      this.glowGain.needsUpdate = true
    })
  }
}
