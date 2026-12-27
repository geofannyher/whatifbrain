// Builds public/models/brain.glb from the BodyParts3D STL files in raw/stl. Missing files are downloaded first (about 60 MB).
// Source: BodyParts3D, (c) The Database Center for Life Science, CC BY-SA 2.1 JP.
import fs from 'node:fs'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

const STL_SOURCE = 'https://raw.githubusercontent.com/Kevin-Mattheus-Moerman/BodyParts3D/2c83c698788cff57f6317bddcf712e7acfbea7d8/assets/BodyParts3D_data/stl'

// name: [files, share of triangles kept]
const PARTS = {
  sfg_L: [['FMA72654'], 0.35], sfg_R: [['FMA72653'], 0.35],
  mfg_L: [['FMA72656'], 0.5], mfg_R: [['FMA72655'], 0.5],
  // The dataset labels this mesh "accessory short gyrus", but it sits on the
  // inferior frontal gyrus.
  ifg_L: [['FMA72702'], 0.5], ifg_R: [['FMA72701'], 0.5],
  orbital: [['BP51'], 0.4],
  precentral_L: [['FMA72662'], 0.45], precentral_R: [['FMA72661'], 0.45],
  postcentral_L: [['FMA72666'], 0.45], postcentral_R: [['FMA72665'], 0.45],
  supramarginal_L: [['FMA72668'], 0.5], supramarginal_R: [['FMA72667'], 0.5],
  angular_L: [['FMA72670'], 0.5], angular_R: [['FMA72669'], 0.5],
  spl_L: [['BP49'], 0.4], spl_R: [['BP50'], 0.4],
  stg_L: [['FMA72801', 'FMA72805'], 0.5], stg_R: [['FMA72800', 'FMA72804'], 0.5],
  mtg_L: [['FMA72686'], 0.5], mtg_R: [['FMA72685'], 0.5],
  itg_L: [['FMA72688'], 0.5], itg_R: [['FMA72687'], 0.5],
  fusiform_L: [['FMA72690'], 0.6], fusiform_R: [['FMA72689'], 0.6],
  parahippocampal_L: [['FMA72706'], 0.6], parahippocampal_R: [['FMA72705'], 0.6],
  occipital_L: [['FMA72976'], 0.45], occipital_R: [['FMA72975'], 0.45],
  cingulate_L: [['FMA72718'], 0.35], cingulate_R: [['FMA72717'], 0.35],
  insula_L: [['FMA72978'], 0.3], insula_R: [['FMA72977'], 0.3],
  cerebellum: [['FMA67944'], 0.12],
  brainstem: [['FMA67943', 'FMA62004', 'FMA61993nsn', 'FMA62394'], 0.06],
  deep_callosum: [['FMA86464'], 0.06],
  deep_caudate: [['FMA72826', 'FMA72827'], 0.25],
  deep_putamen: [['FMA72828', 'FMA72829'], 0.1],
  deep_pallidum: [['FMA72830', 'FMA72831'], 0.06],
  deep_thalamus: [['FMA258714', 'FMA258716'], 0.4],
  deep_hippocampus: [['FMA72713', 'FMA72714'], 0.6],
  deep_amygdala: [['FMA72832', 'FMA72833'], 0.9],
}

/** Share of each part kept in `crowd`, one light mesh of the whole surface for drawing many small brains at once. */
const CROWD_KEEP = 0.025

// Scanner space (mm; +x left, -y front, +z up) to scene space (+y up, +z front).
export const CENTER = [0, 1565, 91]
export const SCALE = 1 / 50
const toScene = (x, y, z) => [(x - CENTER[0]) * SCALE, (z - CENTER[1]) * SCALE, (-y - CENTER[2]) * SCALE]

async function download(files) {
  fs.mkdirSync('raw/stl', { recursive: true })
  const missing = files.filter((f) => !fs.existsSync(`raw/stl/${f}.stl`))
  if (missing.length) console.log(`Downloading ${missing.length} STL files`)
  while (missing.length) await Promise.all(missing.splice(0, 8).map(async (file) => {
    const response = await fetch(`${STL_SOURCE}/${file}.stl`)
    if (!response.ok) throw new Error(`${file}.stl: HTTP ${response.status}`)
    fs.writeFileSync(`raw/stl/${file}.stl`, Buffer.from(await response.arrayBuffer()))
  }))
}

function readStl(file) {
  const b = fs.readFileSync(`raw/stl/${file}.stl`)
  const n = b.readUInt32LE(80)
  const ids = new Map(), pos = [], idx = []
  for (let t = 0; t < n; t++) {
    const tri = []
    for (let v = 0; v < 3; v++) {
      const o = 84 + t * 50 + 12 + v * 12
      const p = [b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8)]
      const key = p.map((c) => Math.round(c * 200)).join()
      let id = ids.get(key)
      if (id === undefined) { id = pos.length / 3; ids.set(key, id); pos.push(...toScene(...p)) }
      tri.push(id)
    }
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) idx.push(...tri)
  }
  return { pos, idx }
}

function normals(pos, idx) {
  const n = new Float32Array(pos.length)
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]
    const u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[c + k] - pos[a + k])
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const o of [a, b, c]) for (let k = 0; k < 3; k++) n[o + k] += f[k]
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l
  }
  return n
}

// Occupancy grid of the full-resolution surface, used to bake ambient occlusion.
const CELL = 1.4 * SCALE, DIM = 160
const grid = new Uint8Array(DIM ** 3)
const cell = (x, y, z) => {
  const i = Math.floor(x / CELL + DIM / 2), j = Math.floor(y / CELL + DIM / 2), k = Math.floor(z / CELL + DIM / 2)
  return i < 0 || j < 0 || k < 0 || i >= DIM || j >= DIM || k >= DIM ? -1 : i + DIM * (j + DIM * k)
}
const DIRS = Array.from({ length: 48 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 48, r = Math.sqrt(1 - y * y), a = i * 2.399963
  return [Math.cos(a) * r, y, Math.sin(a) * r]
})
function occlusion(pos, nor) {
  const ao = new Float32Array(pos.length / 3)
  for (let v = 0; v < ao.length; v++) {
    const o = v * 3
    let open = 0, total = 0
    for (const d of DIRS) {
      const w = d[0] * nor[o] + d[1] * nor[o + 1] + d[2] * nor[o + 2]
      if (w < 0.25) continue
      total += w
      let hit = false
      for (let s = 2.4; s < 13 && !hit; s++) {
        const c = cell(...[0, 1, 2].map((k) => pos[o + k] + d[k] * s * CELL))
        hit = c >= 0 && grid[c] === 1
      }
      if (!hit) open += w
    }
    ao[v] = open / total
  }
  return ao
}

await download(Object.values(PARTS).flatMap(([files]) => files))
await MeshoptSimplifier.ready
await MeshoptEncoder.ready
const loaded = Object.entries(PARTS).map(([name, [files, keep]]) => {
  const pos = [], idx = []
  for (const f of files) {
    const m = readStl(f), base = pos.length / 3
    for (const p of m.pos) pos.push(p)
    for (const i of m.idx) idx.push(i + base)
  }
  if (!name.startsWith('deep_')) for (let i = 0; i < pos.length; i += 3) { const c = cell(pos[i], pos[i + 1], pos[i + 2]); if (c >= 0) grid[c] = 1 }
  return { name, keep, pos: new Float32Array(pos), idx: new Uint32Array(idx) }
})

const doc = new Document()
doc.getRoot().getAsset().copyright = 'BodyParts3D, (c) The Database Center for Life Science, CC BY-SA 2.1 JP. Modified.'
const buffer = doc.createBuffer(), scene = doc.createScene()
let total = 0
function add(name, small, pos) {
  const [remap, count] = MeshoptSimplifier.compactMesh(small)
  const p = new Float32Array(count * 3)
  remap.forEach((to, from) => { if (to !== 0xffffffff) p.set(pos.subarray(from * 3, from * 3 + 3), to * 3) })
  const n = normals(p, small), ao = occlusion(p, n)
  const color = new Uint8Array(count * 4)
  ao.forEach((a, i) => color.fill(Math.round(a * 255), i * 4, i * 4 + 4))
  const acc = (type, array, norm = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(norm).setBuffer(buffer)
  const prim = doc.createPrimitive()
    .setIndices(acc('SCALAR', small)).setAttribute('POSITION', acc('VEC3', p))
    .setAttribute('NORMAL', acc('VEC3', n)).setAttribute('COLOR_0', acc('VEC4', color, true))
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)))
  total += small.length / 3
}
const simplify = ({ idx, pos }, keep, error) => MeshoptSimplifier.simplify(idx, pos, 3, Math.floor((idx.length * keep) / 3) * 3, error)[0]
for (const part of loaded) add(part.name, simplify(part, part.keep, 0.02), part.pos)

const crowd = { pos: [], idx: [] }
for (const part of loaded.filter((p) => !p.name.startsWith('deep_'))) {
  const base = crowd.pos.length / 3
  for (const i of simplify(part, part.name === 'cerebellum' || part.name === 'brainstem' ? CROWD_KEEP / 3 : CROWD_KEEP, 0.2)) crowd.idx.push(i + base)
  for (const p of part.pos) crowd.pos.push(p)
}
add('crowd', new Uint32Array(crowd.idx), new Float32Array(crowd.pos))
console.log(`crowd: ${crowd.idx.length / 3} triangles`)
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
await io.write('public/models/brain.glb', doc)
console.log(`${loaded.length} parts, ${total} triangles, ${(fs.statSync('public/models/brain.glb').size / 1e6).toFixed(2)} MB`)
