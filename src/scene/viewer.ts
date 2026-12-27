import gsap from 'gsap'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { regions, stories, type Focus, type ModeId, type StoryId } from '../content'
import { Flood, FLOOD_SECONDS } from './flood'
import { Memory } from './memory'
import { Pathways, toScene } from './pathways'
import { Book, Feed, LongVideo, Sight, type Pass } from './props'
import { backdropFragment, backdropVertex, depthFragment, MAX_FOCI, tissueFragment, tissueVertex } from './shaders'

const FOV = 30
const BRAIN_RADIUS = 1.88
const EXPLORE_VIEW: [number, number] = [52, 74]
const COMPARE_VIEW: [number, number] = [126, 76]
/** Scene units that must fit once the book or the screens stand in front of the brain, and how far the brain moves aside for them. */
const STORY_FIT = { width: 4.75, height: 4.1, aside: 0.6 }
const HALF_FIT = { width: 4.75, height: 3.9 }
/** Growth of a pathway that is there but seldom used, and of the pathways in the single-story modes. */
const QUIET = 0.12
const STORY_GROWTH = 0.52
const STORY_IDS = ['reading', 'scroll'] as const
/** Correct answers per 100 in Wei 2026: one continuous video against the same minutes cut into short clips. */
const RECALL = { reading: 66, scroll: 43 }
const MEMORY_SECONDS = 8

const LOOKS: Record<ModeId, { inner: string; outer: string; signal: string }> = {
  explore: { inner: '#e6eddf', outer: '#bccdb9', signal: '#ffb43f' },
  reading: { inner: '#2f2d17', outer: '#0e0f08', signal: '#ffb43f' },
  scroll: { inner: '#172a35', outer: '#070d12', signal: '#7fdcf2' },
  compare: { inner: '#1b2822', outer: '#090e0c', signal: '#9fd8ae' },
}
const PART_COLOR: Record<string, string> = { cerebellum: '#d5d3bf', brainstem: '#dcd2b4' }
const DEEP_COLOR: Record<string, string> = {
  deep_callosum: '#8b917f', deep_caudate: '#b5ab8c', deep_putamen: '#8f8a70', deep_pallidum: '#a09a7c',
  deep_thalamus: '#7f8573', deep_hippocampus: '#c2b48f', deep_amygdala: '#a89a78',
}

type Marker = { step: number; x: number; y: number }
type Callbacks = { onPick: (regionId: string | null) => void; onMarkers: (markers: Marker[]) => void; onFlood: (share: number) => void }
type Rect = { x: number; y: number; width: number; height: number }

export class BrainViewer {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
  private controls: OrbitControls
  private shared = {
    uGlass: { value: 0 }, uTime: { value: 0 }, uSignal: { value: new THREE.Color(LOOKS.explore.signal) },
    uFoci: { value: Array.from({ length: MAX_FOCI }, () => new THREE.Vector4(0, 0, 0, 1)) },
    uGain: { value: new Array<number>(MAX_FOCI).fill(0) },
  }
  private backdrop = {
    uIn: { value: new THREE.Color() }, uOut: { value: new THREE.Color() },
    uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 },
  }
  /** Colours of the current mode. In compare mode each half blends from these to its own look. */
  private mood = { inner: new THREE.Color(LOOKS.explore.inner), outer: new THREE.Color(LOOKS.explore.outer), signal: new THREE.Color(LOOKS.explore.signal) }
  private tissue = new Map<string, { mesh: THREE.Mesh; picked: { value: number } }>()
  private deep = new THREE.Group()
  private pathways: Record<StoryId, Pathways>
  private pathOpacity: Record<StoryId, { value: number }> = { reading: { value: 0 }, scroll: { value: 0 } }
  private mode: ModeId = 'explore'
  private story: gsap.core.Timeline | null = null
  /** 0 is one brain in the middle, 1 is two brains side by side. */
  private split = { value: 0 }
  private habit: Record<StoryId, { value: number }> = { reading: { value: QUIET }, scroll: { value: QUIET } }
  private caseShare = { value: 0 }
  private caseFoci: Focus[] = []
  private memory: Record<StoryId, Memory>
  private memoryShare = { value: 0 }
  private memoryClock = 1
  private flood = { reading: new Flood('order'), scroll: new Flood('clutter') }
  private floodShare = { value: 0 }
  /** Seconds since the flood began. It keeps running, because pieces keep falling off. */
  private floodClock = 0
  private book = new Book()
  private feed = new Feed()
  private longVideo = new LongVideo()
  private sight = { reading: new Sight(new THREE.Color(LOOKS.reading.signal), 'book'), scroll: new Sight(new THREE.Color(LOOKS.scroll.signal), 'screen') }
  private propShare: Record<StoryId, { value: number }> = { reading: { value: 0 }, scroll: { value: 0 } }
  /** 0 is the brain alone, 1 leaves room for the book and the screens. */
  private room = { value: 0 }
  private stage: Rect = { x: 0, y: 0, width: 1, height: 1 }
  private storyZoom = 1
  private halfZoom = 1
  private distance = 8
  private playing = true
  private spinning = true
  private dirty = true
  private last = performance.now()
  private press = { x: 0, y: 0, time: 0 }

  constructor(private canvas: HTMLCanvasElement, private callbacks: Callbacks, private reducedMotion: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))

    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ vertexShader: backdropVertex, fragmentShader: backdropFragment, uniforms: this.backdrop, depthTest: false, depthWrite: false }),
    )
    quad.renderOrder = -10
    quad.frustumCulled = false
    this.scene.add(quad, this.deep)

    this.pathways = {
      reading: new Pathways(stories.reading, new THREE.Color(LOOKS.reading.signal)),
      scroll: new Pathways(stories.scroll, new THREE.Color(LOOKS.scroll.signal)),
    }
    this.memory = {
      reading: new Memory(RECALL.reading, true, new THREE.Color(LOOKS.reading.signal)),
      scroll: new Memory(RECALL.scroll, false, new THREE.Color(LOOKS.scroll.signal)),
    }
    for (const id of STORY_IDS) this.scene.add(this.pathways[id].group, this.memory[id].group)
    this.scene.add(this.book.group, this.feed.group, this.longVideo.group, this.sight.reading.group, this.sight.scroll.group, this.flood.reading.group, this.flood.scroll.group)

    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.enablePan = false
    this.controls.minPolarAngle = 0.35
    this.controls.maxPolarAngle = 2.5
    this.controls.addEventListener('change', this.mark)
    this.controls.addEventListener('start', () => {
      this.spinning = false
      gsap.killTweensOf(this.orbit)
    })
    canvas.addEventListener('pointerdown', (e) => (this.press = { x: e.clientX, y: e.clientY, time: performance.now() }))
    canvas.addEventListener('pointerup', this.onTap)
    this.renderer.setAnimationLoop(this.frame)
  }

  private mark = () => {
    this.dirty = true
  }

  /** Tween length, or next to nothing for visitors who asked for less motion. */
  private time(seconds: number) {
    return this.reducedMotion ? 0.01 : seconds
  }

  async load() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const url = `${import.meta.env.BASE_URL}models/brain.glb`
    const gltf = await loader.loadAsync(url)
    const meshes: THREE.Mesh[] = []
    gltf.scene.updateMatrixWorld(true)
    gltf.scene.traverse((o) => o instanceof THREE.Mesh && meshes.push(o))
    // Depth first, colour second: the glass then shows one clean surface instead of overlapping folds.
    const depthOnly = new THREE.ShaderMaterial({ vertexShader: tissueVertex, fragmentShader: depthFragment, transparent: true, colorWrite: false })
    for (const mesh of meshes) {
      const isDeep = mesh.name.startsWith('deep_')
      const picked = { value: 0 }
      mesh.material = new THREE.ShaderMaterial({
        vertexShader: tissueVertex, fragmentShader: tissueFragment, transparent: !isDeep,
        uniforms: {
          ...this.shared, uPicked: picked,
          uBase: { value: new THREE.Color(isDeep ? DEEP_COLOR[mesh.name] : (PART_COLOR[mesh.name] ?? '#ece7d8')) },
          uFold: { value: new THREE.Color(isDeep ? '#23281f' : '#3f5044') },
          uPick: { value: new THREE.Color('#2f9e62') }, uGhost: { value: isDeep ? 0 : 1 },
        },
      })
      if (isDeep) {
        this.deep.attach(mesh)
        continue
      }
      const depth = new THREE.Mesh(mesh.geometry, depthOnly)
      this.scene.attach(mesh)
      depth.matrixAutoUpdate = false
      depth.matrix.copy(mesh.matrixWorld)
      depth.renderOrder = 1
      mesh.renderOrder = 2
      this.scene.add(depth)
      this.tissue.set(mesh.name, { mesh, picked })
    }
    this.placeCamera(EXPLORE_VIEW)
  }

  /** The part of the canvas left free by the interface, in CSS pixels. */
  setStage(stage: Rect) {
    this.stage = stage
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.backdrop.uAspect.value = width / height

    const zoom = this.camera.position.length() / this.distance || 1
    const whole = Math.min(stage.height, stage.width * 1.06), perUnit = whole / (2 * BRAIN_RADIUS)
    this.storyZoom = Math.min(stage.width / STORY_FIT.width, stage.height / STORY_FIT.height) / perUnit
    this.halfZoom = Math.min(stage.width / 2 / HALF_FIT.width, stage.height / HALF_FIT.height) / perUnit
    this.distance = BRAIN_RADIUS / Math.tan(THREE.MathUtils.degToRad(FOV / 2)) / (whole / height)
    this.camera.far = this.distance * 4
    this.controls.minDistance = this.distance * 0.55
    this.controls.maxDistance = this.distance * 1.5
    if (this.camera.position.lengthSq() > 0) this.camera.position.setLength(this.distance * THREE.MathUtils.clamp(zoom, 0.55, 1.5))
    this.mark()
  }

  setMode(mode: ModeId) {
    if (mode === this.mode) return
    this.mode = mode
    this.story?.kill()
    this.pick(null)
    const look = LOOKS[mode]
    for (const key of ['inner', 'outer', 'signal'] as const) {
      const { r, g, b } = new THREE.Color(look[key])
      gsap.to(this.mood[key], { r, g, b, duration: this.time(1.1), ease: 'power2.inOut', overwrite: true, onUpdate: this.mark })
    }
    const to = (target: { value: number }, value: number, seconds: number, delay = 0) =>
      gsap.to(target, { value, duration: this.time(seconds), delay: this.reducedMotion ? 0 : delay, ease: 'power2.inOut', overwrite: true, onUpdate: this.mark })
    to(this.shared.uGlass, mode === 'explore' ? 0 : 1, 1.4)
    to(this.split, mode === 'compare' ? 1 : 0, 1.3, mode === 'compare' ? 0.35 : 0)
    to(this.caseShare, 0, 0.3)
    to(this.memoryShare, 0, 0.3)
    to(this.floodShare, 0, 0.3)
    for (const id of STORY_IDS) {
      const shown = id === mode || mode === 'compare'
      to(this.pathOpacity[id], shown ? 1 : 0, shown ? 0.8 : 0.4)
      to(this.propShare[id], shown ? 1 : 0, shown ? 0.9 : 0.4, shown ? 0.5 : 0)
    }
    to(this.room, mode === 'explore' ? 0 : 1, 1.4)

    if (mode === 'explore') {
      const fade = { value: 1 }, from = [...this.shared.uGain.value]
      this.story = gsap.timeline({ onUpdate: this.mark }).to(fade, {
        value: 0, duration: this.time(0.5), onUpdate: () => from.forEach((g, i) => (this.shared.uGain.value[i] = g * fade.value)),
      })
      this.fly(EXPLORE_VIEW)
      return
    }
    if (mode === 'compare') {
      STORY_IDS.forEach((id) => this.pathways[id].revealAll())
      STORY_IDS.forEach((id) => (this.habit[id].value = QUIET))
      this.fly(COMPARE_VIEW)
      return
    }

    const active = this.pathways[mode], { foci, paths, view } = stories[mode], quick = this.reducedMotion
    this.shared.uGain.value.fill(0)
    active.gains.fill(0)
    this.aim(active.centers, foci)
    paths.forEach((_, i) => (active.reveal(i).value = quick ? 1 : 0))
    const story = gsap.timeline({ delay: quick ? 0 : 0.7, onUpdate: this.mark })
    foci.forEach((f, i) => story.to(active.gains, { [i]: 1, duration: this.time(0.8), ease: 'power2.out' }, quick ? 0 : f.step * 1.15))
    if (!quick) paths.forEach((p, i) => story.to(active.reveal(i), { value: 1, duration: 1.15, ease: 'sine.inOut' }, foci[p.from].step * 1.15 + 0.25))
    this.story = story
    this.fly(view)
  }

  private aim(centers: THREE.Vector3[], foci: Focus[]) {
    centers.forEach((c, i) => this.shared.uFoci.value[i].set(c.x, c.y, c.z, foci[i].radius / 50))
  }

  /** Brightens one step of the current story, or all of them with null. */
  focusStep(step: number | null) {
    if (this.mode !== 'reading' && this.mode !== 'scroll') return
    const active = this.pathways[this.mode], { foci } = stories[this.mode]
    this.story?.progress(1)
    foci.forEach((f, i) => gsap.to(active.gains, {
      [i]: step === null ? 1 : f.step === step ? 1.35 : 0.28, duration: this.time(0.45), onUpdate: this.mark,
    }))
  }

  /** Thickness of the practised pathway in each half of compare mode, from 0 to 1. Illustrative. */
  setHabit(level: Record<StoryId, number>, seconds = 0.6) {
    for (const id of STORY_IDS) gsap.to(this.habit[id], { value: QUIET + (1 - QUIET) * level[id], duration: this.time(seconds), ease: 'power2.out', overwrite: true, onUpdate: this.mark })
  }

  /** Areas involved in the chosen situation. They light up equally in both brains. */
  showCase(foci: Focus[] | null) {
    if (foci) this.caseFoci = foci
    gsap.to(this.caseShare, { value: foci ? 1 : 0, duration: this.time(0.5), overwrite: true, onUpdate: this.mark })
  }

  /** Swaps the pathways for the 100 pieces of information, and plays them coming in. */
  showMemory(on: boolean) {
    if (on) this.memoryClock = this.playing && !this.reducedMotion ? 0 : 1
    gsap.to(this.memoryShare, { value: on ? 1 : 0, duration: this.time(0.6), overwrite: true, onUpdate: this.mark })
  }

  /** Puts the screens or the book away in compare mode, for a half that is about life without them. */
  showProps(scroll: boolean, reading: boolean) {
    const shown = { scroll, reading }
    for (const id of STORY_IDS) gsap.to(this.propShare[id], { value: shown[id] ? 1 : 0, duration: this.time(0.6), overwrite: true, onUpdate: this.mark })
  }

  /** Swaps the pathways for one day of media, and plays it from the start. */
  showFlood(on: boolean) {
    if (on) this.floodClock = this.reducedMotion || !this.playing ? FLOOD_SECONDS * 1.2 : 0
    gsap.to(this.floodShare, { value: on ? 1 : 0, duration: this.time(0.6), overwrite: true, onUpdate: this.mark })
  }

  pick(regionId: string | null) {
    const region = regions.find((r) => r.id === regionId)
    this.tissue.forEach(({ picked }, name) => gsap.to(picked, {
      value: region?.parts.includes(name) ? 1 : 0, duration: this.time(0.35), overwrite: true, onUpdate: this.mark,
    }))
  }

  lookAtRegion(regionId: string) {
    const region = regions.find((r) => r.id === regionId)
    if (region) this.fly(region.view)
    this.spinning = false
  }

  setPlaying(playing: boolean) {
    this.playing = playing
    this.mark()
  }

  /** `zoom` is relative to the fitted distance, so a flight stays right when the stage is resized under it. */
  private orbit = { azimuth: 0, polar: 0, zoom: 1 }

  private placeCamera([azimuth, polar]: [number, number], distance = this.distance) {
    this.camera.position.setFromSphericalCoords(distance, THREE.MathUtils.degToRad(polar), THREE.MathUtils.degToRad(azimuth))
    this.camera.lookAt(0, 0, 0)
    this.mark()
  }

  private fly([azimuth, polar]: [number, number]) {
    const now = new THREE.Spherical().setFromVector3(this.camera.position)
    this.orbit = { azimuth: THREE.MathUtils.radToDeg(now.theta), polar: THREE.MathUtils.radToDeg(now.phi), zoom: now.radius / this.distance }
    const turn = ((azimuth - this.orbit.azimuth + 540) % 360) - 180
    gsap.to(this.orbit, {
      azimuth: this.orbit.azimuth + turn, polar, zoom: 1, duration: this.time(1.5), ease: 'power3.inOut',
      onUpdate: () => this.placeCamera([this.orbit.azimuth, this.orbit.polar], this.orbit.zoom * this.distance),
    })
  }

  private onTap = (e: PointerEvent) => {
    if (this.mode !== 'explore' || performance.now() - this.press.time > 400) return
    if (Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 6) return
    const box = this.canvas.getBoundingClientRect()
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), this.camera)
    const hit = ray.intersectObjects([...this.tissue.values()].map((t) => t.mesh))[0]
    this.callbacks.onPick(regions.find((r) => hit && r.parts.includes(hit.object.name))?.id ?? null)
  }

  private frame = () => {
    const now = performance.now(), delta = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const animate = this.playing && !this.reducedMotion
    if (animate && this.mode !== 'explore') {
      this.shared.uTime.value += delta
      this.memoryClock = Math.min(1, this.memoryClock + delta / MEMORY_SECONDS)
      this.floodClock += delta
      this.mark()
    }
    this.controls.autoRotate = animate && this.spinning && this.mode === 'explore'
    this.controls.autoRotateSpeed = 0.7
    this.controls.update(delta)
    if (!this.dirty) return
    this.dirty = false

    this.deep.visible = this.shared.uGlass.value > 0.01
    if (this.mode === 'reading' || this.mode === 'scroll') this.pathways[this.mode].gains.forEach((g, i) => (this.shared.uGain.value[i] = g))
    if (this.split.value < 0.001) {
      this.renderer.setScissorTest(false)
      this.draw(null)
    } else {
      const width = this.canvas.clientWidth, height = this.canvas.clientHeight, middle = this.stage.x + this.stage.width / 2
      this.renderer.setScissorTest(true)
      this.renderer.setScissor(0, 0, middle, height)
      this.draw('scroll')
      this.renderer.setScissor(middle, 0, width - middle, height)
      this.draw('reading')
    }
    if (this.floodShare.value > 0) this.callbacks.onFlood(Math.min(1, this.floodClock / FLOOD_SECONDS))
    this.callbacks.onMarkers(this.markers())
  }

  /** Draws the whole stage, or the half that belongs to one habit. */
  private draw(side: StoryId | null) {
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight, { stage } = this
    const split = side ? this.split.value : 0
    this.camera.zoom = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1, this.storyZoom, this.room.value), this.halfZoom, split)
    const spread = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)), eye = this.camera.position
    // The brain steps away from its own face, on whichever side of the screen that is.
    const aside = STORY_FIT.aside * this.room.value * (eye.x / Math.hypot(eye.x, eye.z)) * ((height * this.camera.zoom) / (spread * this.distance))
    const cx = stage.x + stage.width * (0.5 + (side === 'scroll' ? -0.25 : 0.25) * split) + aside, cy = stage.y + stage.height / 2
    this.camera.setViewOffset(width, height, width / 2 - cx, height / 2 - cy, width, height)
    this.backdrop.uCenter.value.set(cx / width, 1 - cy / height)

    const look = LOOKS[side ?? this.mode]
    const blend = (target: THREE.Color, from: THREE.Color, hex: string) => target.copy(from).lerp(new THREE.Color(hex), split)
    blend(this.backdrop.uIn.value, this.mood.inner, look.inner)
    blend(this.backdrop.uOut.value, this.mood.outer, look.outer)
    blend(this.shared.uSignal.value, this.mood.signal, look.signal)

    const share = this.caseShare.value, memory = this.memoryShare.value, pathless = Math.max(memory, this.floodShare.value)
    if (side && this.mode === 'compare') {
      const { centers } = this.pathways[side], { foci } = stories[side], gain = this.shared.uGain.value.fill(0)
      this.aim(centers, foci)
      const network = split * (0.15 + 0.85 * this.habit[side].value) * (1 - share) * (1 - pathless)
      foci.forEach((_, i) => (gain[i] = network))
      if (share > 0) this.caseFoci.forEach((f, i) => {
        const at = toScene(f.at), slot = foci.length + i
        if (slot >= MAX_FOCI) return
        this.shared.uFoci.value[slot].set(at.x, at.y, at.z, f.radius / 50)
        gain[slot] = share
      })
    }

    const pixelsPerUnit = (height * this.renderer.getPixelRatio() * this.camera.zoom) / spread
    this.drawProps(side, split, memory, pixelsPerUnit)
    for (const id of STORY_IDS) {
      const target = side === id ? this.habit[id].value : QUIET
      const growth = THREE.MathUtils.lerp(STORY_GROWTH, target, split)
      this.pathways[id].update({
        time: this.shared.uTime.value, pixelsPerUnit, growth,
        opacity: this.pathOpacity[id].value * THREE.MathUtils.lerp(1, side === id ? 1 : 0.7, split) * (1 - 0.55 * share) * (1 - pathless),
        glow: THREE.MathUtils.lerp(1, side === id ? 0.2 + 0.8 * growth : 0.12, split) * (1 - share),
      })
      this.memory[id].update({ clock: this.memoryClock, time: this.shared.uTime.value, pixelsPerUnit, opacity: side === id ? split * memory : 0 })
    }
    this.renderer.render(this.scene, this.camera)
  }

  private drawProps(side: StoryId | null, split: number, memory: number, pixelsPerUnit: number) {
    const ratio = this.renderer.getPixelRatio(), bottom = this.canvas.clientHeight - this.stage.y - this.stage.height
    const toCamera = this.camera.position.clone().normalize()
    const pass: Omit<Pass, 'opacity'> = {
      time: this.shared.uTime.value, toCamera,
      edge: new THREE.Vector3(bottom + 6, bottom + this.stage.height + 6, 26).multiplyScalar(ratio),
    }
    // From straight ahead they would stand between the viewer and the brain.
    const clear = 1 - THREE.MathUtils.smoothstep(toCamera.z, 0.6, 0.88)
    const share = (id: StoryId) => this.propShare[id].value * clear * (side && side !== id ? 1 - split : 1)
    // The study behind the 100 dots compared clips with one whole video, so no book there.
    this.book.update({ ...pass, opacity: share('reading') * (1 - memory) })
    this.longVideo.update({ ...pass, opacity: share('reading') * memory }, this.memoryClock)
    this.feed.update({ ...pass, opacity: share('scroll') })
    // The 100 dots make this same trip on their own.
    for (const id of STORY_IDS) this.sight[id].update(pass.time, share(id) * (1 - Math.max(memory, this.floodShare.value)), pixelsPerUnit)
    for (const id of STORY_IDS) this.flood[id].update(this.floodClock, side === id ? share(id) * split * this.floodShare.value : 0, pass.edge)
  }

  private markers(): Marker[] {
    if ((this.mode !== 'reading' && this.mode !== 'scroll') || this.split.value > 0.02) return []
    const { foci } = stories[this.mode], { centers, gains } = this.pathways[this.mode]
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight
    return foci.flatMap((f, i) => {
      if (!f.marker || gains[i] < 0.15) return []
      const p = centers[i].clone().project(this.camera)
      return [{ step: f.step, x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height }]
    })
  }
}
