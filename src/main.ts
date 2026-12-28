import '@fontsource-variable/bricolage-grotesque/opsz.css'
import '@fontsource-variable/hanken-grotesk'
import { inject } from '@vercel/analytics'
import './style.css'
import { cite, finding, renderCompare } from './compare'
import { regions, sources, stories, type ModeId } from './content'
import { BrainViewer } from './scene/viewer'

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const canvas = $<HTMLCanvasElement>('#brain'), stage = $('#stage'), copy = $('#copy'), status = $('#status')
const markerLayer = $('#markers'), motion = $<HTMLButtonElement>('#motion'), dialog = $<HTMLDialogElement>('#sources')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

let mode: ModeId = 'compare'
let region: string | null = null
let step: number | null = null
let playing = true
let viewer: BrainViewer | null = null
let leaveCompare: (() => void) | null = null
/** Headings over the brains that count up while a day of media goes by. */
let counters: ((share: number) => void)[] = []

function render() {
  document.body.dataset.mode = mode
  $('#disclaimer').hidden = mode === 'explore'
  $('#disclaimer').textContent = mode === 'compare' ? 'Ilustrasi, bukan hasil scan.' : 'Ilustrasi, bukan hasil scan. Posisi titik adalah perkiraan.'
  $('#halves').hidden = mode !== 'compare'
  leaveCompare?.()
  leaveCompare = null
  if (mode === 'compare') {
    leaveCompare = renderCompare(copy, () => viewer, (halves) => {
      counters = []
      halves.forEach(({ title, lines, count }, i) => {
        $('#halves').children[i].innerHTML = `<strong>${title}</strong>${lines.map((l) => `<span>${l}</span>`).join('')}`
        const heading = $('#halves').children[i].firstElementChild!
        if (count) counters.push((share) => (heading.textContent = count(share)))
      })
      layout()
    })
    return
  }
  if (mode === 'explore') {
    const current = regions.find((r) => r.id === region)
    copy.innerHTML = `
      <h1 id="title">Putar otaknya, lalu ketuk satu bagian.</h1>
      <p class="lead" aria-live="polite">${current ? `<strong>${current.name}.</strong> ${current.text}` : 'Mau langsung tahu dampaknya? Buka Bandingkan, lalu isi berapa jam kamu scroll tiap hari.'}</p>
      <div class="regions">${regions.map((r) => `<button type="button" data-region="${r.id}" aria-pressed="${r.id === region}">${r.name}</button>`).join('')}</div>`
    return
  }
  const story = stories[mode]
  copy.innerHTML = `
    <h1 id="title">${story.title}</h1>
    <p class="lead">${story.gist}</p>
    <ol class="steps">${story.steps.map((s, i) => `
      <li><button type="button" data-step="${i}" aria-expanded="${i === step}" aria-controls="step-${i}"><span class="number" aria-hidden="true">${i + 1}</span><span>${s.name}<small>${s.term}</small></span></button>
      <p id="step-${i}" ${i === step ? '' : 'hidden'}>${s.text}${cite(s.source)}</p></li>`).join('')}
    </ol>
    <p class="note">${story.note}</p>
    <h2>${story.repeatTitle}</h2>
    ${story.repeat.map(finding).join('')}
    <button type="button" class="solid" data-go="compare">Lihat bedanya di Bandingkan</button>`
}

function setMode(next: ModeId) {
  mode = next
  region = null
  $<HTMLMetaElement>('meta[name=theme-color]').content = next === 'explore' ? '#d3dfcf' : '#090e0c'
  // The first step opens on entry so the panel explains itself; nothing is dimmed until a step is chosen.
  step = next === 'reading' || next === 'scroll' ? 0 : null
  render()
  copy.scrollTop = 0
  layout()
  viewer?.setMode(next)
}

function setStep(next: number | null) {
  step = next
  copy.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((button, i) => {
    button.setAttribute('aria-expanded', String(i === step))
    $(`#step-${i}`).hidden = i !== step
  })
  if (step !== null) copy.querySelector(`[data-step="${step}"]`)?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' })
  viewer?.focusStep(step)
}

function setRegion(next: string | null, turn: boolean) {
  region = next
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.region : undefined
  render()
  if (focused) copy.querySelector<HTMLElement>(`[data-region="${focused}"]`)?.focus()
  viewer?.pick(next)
  if (next && turn) viewer?.lookAtRegion(next)
}

function layout() {
  const box = stage.getBoundingClientRect()
  // Keep the brain clear of the captions along the bottom edge and, in compare mode, the ones along the top.
  const captions = mode === 'compare' ? [...document.querySelectorAll<HTMLElement>('#halves span')] : []
  const top = Math.max(0, ...captions.map((c) => c.offsetTop + c.offsetHeight + 6))
  viewer?.setStage({ x: box.left, y: box.top + top, width: box.width, height: Math.max(1, box.height - top - 40) })
}

function showMotionLabel() {
  motion.textContent = playing ? 'Jeda gerakan' : 'Putar gerakan'
}

const markerButtons: HTMLButtonElement[] = []
function drawMarkers(markers: { step: number; x: number; y: number }[]) {
  const box = stage.getBoundingClientRect()
  while (markerButtons.length < markers.length) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'marker'
    button.innerHTML = '<span class="number"></span>'
    button.addEventListener('click', () => setStep(step === Number(button.dataset.marker) ? null : Number(button.dataset.marker)))
    markerLayer.append(button)
    markerButtons.push(button)
  }
  markerButtons.forEach((button, i) => {
    const m = markers[i]
    button.hidden = !m
    if (!m || mode === 'explore' || mode === 'compare') return
    button.dataset.marker = String(m.step)
    button.firstElementChild!.textContent = String(m.step + 1)
    button.setAttribute('aria-label', `${m.step + 1}. ${stories[mode].steps[m.step].name}`)
    button.setAttribute('aria-pressed', String(m.step === step))
    button.style.transform = `translate(${m.x - box.left}px, ${m.y - box.top}px) translate(-50%, -50%)`
  })
}

async function start() {
  status.replaceChildren()
  document.body.classList.add('loading')
  try {
    viewer ??= new BrainViewer(canvas, { onPick: (id) => setRegion(id, false), onMarkers: drawMarkers, onFlood: (share) => counters.forEach((show) => show(share)) }, reducedMotion)
  } catch {
    status.innerHTML = '<p>Browser ini tidak bisa menampilkan 3D (WebGL mati). Penjelasannya tetap bisa dibaca di panel.</p>'
    document.body.classList.remove('loading')
    return
  }
  layout()
  try {
    await viewer.load()
  } catch {
    status.innerHTML = '<p>Model otak gagal dimuat. Cek koneksi, lalu coba lagi.</p><button type="button" class="solid">Muat ulang model</button>'
    status.querySelector('button')!.addEventListener('click', start)
    document.body.classList.remove('loading')
    return
  }
  viewer.setLook(mode)
  document.body.classList.remove('loading')
  document.body.classList.add('ready')
  motion.hidden = reducedMotion
  // The visitor may have switched mode while the model was still loading.
  if (mode !== 'explore') setMode(mode)
}

$('#modes').addEventListener('change', (e) => setMode((e.target as HTMLInputElement).value as ModeId))
copy.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button')
  if (button?.dataset.region) setRegion(button.dataset.region === region ? null : button.dataset.region, true)
  if (button?.dataset.go) document.querySelector<HTMLInputElement>(`#modes [value=${button.dataset.go}]`)!.click()
  if (button?.dataset.step) setStep(Number(button.dataset.step) === step ? null : Number(button.dataset.step))
})
motion.addEventListener('click', () => {
  playing = !playing
  viewer?.setPlaying(playing)
  showMotionLabel()
})
$('#open-sources').addEventListener('click', () => dialog.showModal())
$('#close-sources').addEventListener('click', () => dialog.close())
dialog.addEventListener('click', (e) => e.target === dialog && dialog.close())
$('#source-list').innerHTML = Object.values(sources).map((s) => `<li><a href="${s.url}" target="_blank" rel="noreferrer">${s.title}</a><span>${s.where}</span></li>`).join('')

new ResizeObserver(layout).observe(stage)
showMotionLabel()
render()
start()
// Counts visits on Vercel. Remove it when the site is hosted elsewhere.
if (import.meta.env.PROD) inject()
