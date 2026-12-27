import * as THREE from 'three'
import { lineArt, SWARM_GRID, swarmArt } from './art'
import { seeded } from './pathways'
import { BOOK, EYES, onRing, RING, STEP } from './props'
import { floodFragment, floodVertex } from './shaders'

/** Seconds in which one day of scrolling or reading goes by. */
export const FLOOD_SECONDS = 10
const PIECES = 240
const ROWS = 6
const PER_ROW = 5

type Piece = { from: THREE.Vector3; to: THREE.Vector3; arrive: number; kind: number; tile: number }

/** Clips and signs from every screen: faster and faster, in and around the brain, until some fall off. */
function clutter(): Piece[] {
  const random = seeded(613)
  return Array.from({ length: PIECES }, (_, i) => {
    const part = random(), inside = part < 0.45, falls = part > 0.8
    const direction = new THREE.Vector3(random() - 0.5, random() - 0.42, random() - 0.5).normalize()
    const depth = inside ? 0.85 * Math.cbrt(random()) : 0.92 + random() * 0.18
    return {
      from: onRing(EYES + (Math.floor(random() * 3) - 1) * STEP, RING).add(new THREE.Vector3((random() - 0.5) * 0.4, (random() - 0.5) * 0.8, 0)),
      to: direction.multiply(new THREE.Vector3(1.3, 1.25, 1.75)).multiplyScalar(depth).add(new THREE.Vector3(0, 0.15, 0.05)),
      arrive: (FLOOD_SECONDS - 1) * Math.sqrt(i / PIECES), kind: falls ? 1 : 0, tile: Math.floor(random() * SWARM_GRID ** 2),
    }
  })
}

/** Lines from the book: one at a time, each next to the one before it. */
const order = (): Piece[] => Array.from({ length: ROWS * PER_ROW }, (_, i) => ({
  from: onRing(BOOK.angle, BOOK.radius),
  to: new THREE.Vector3(0.35, 0.85 - Math.floor(i / PER_ROW) * 0.24, 0.95 - (i % PER_ROW) * 0.47),
  arrive: ((FLOOD_SECONDS - 1) * i) / (ROWS * PER_ROW), kind: 0, tile: 0,
}))

/** What one day of a habit sends past the eyes, drawn as pieces that pile up in the brain. The number of pieces is an illustration. */
export class Flood {
  readonly group = new THREE.Group()
  private material: THREE.ShaderMaterial

  constructor(kind: 'clutter' | 'order') {
    const messy = kind === 'clutter', pieces = messy ? clutter() : order(), random = seeded(41)
    const plane = new THREE.PlaneGeometry(1, 1), geometry = new THREE.InstancedBufferGeometry()
    geometry.index = plane.index
    geometry.setAttribute('position', plane.attributes.position)
    geometry.setAttribute('uv', plane.attributes.uv)
    const fill = (name: string, size: number, values: (p: Piece) => number[]) =>
      geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(pieces.flatMap(values)), size))
    fill('aFrom', 3, (p) => p.from.toArray())
    fill('aTo', 3, (p) => p.to.toArray())
    fill('aArrive', 1, (p) => [p.arrive])
    fill('aKind', 1, (p) => [p.kind])
    fill('aTile', 1, (p) => [p.tile])
    fill('aSeed', 1, () => [random()])
    geometry.instanceCount = pieces.length
    this.material = new THREE.ShaderMaterial({
      vertexShader: floodVertex, fragmentShader: floodFragment, transparent: true, depthTest: false, depthWrite: false,
      uniforms: {
        uMap: { value: messy ? swarmArt() : lineArt() }, uGrid: { value: messy ? SWARM_GRID : 1 }, uMess: { value: messy ? 1 : 0 },
        uSize: { value: messy ? 0.5 : 0.44 }, uFlight: { value: messy ? 0.8 : 1 }, uClock: { value: 0 }, uOpacity: { value: 0 }, uEdge: { value: new THREE.Vector3() },
      },
    })
    const mesh = new THREE.Mesh(geometry, this.material)
    mesh.frustumCulled = false
    mesh.renderOrder = 9
    this.group.add(mesh)
  }

  update(clock: number, opacity: number, edge: THREE.Vector3) {
    this.group.visible = opacity > 0.002
    this.material.uniforms.uClock.value = clock
    this.material.uniforms.uOpacity.value = opacity
    this.material.uniforms.uEdge.value.copy(edge)
  }
}
