import { bands, flood, limits, topics, type Caption, type Side } from './compare-content'
import { sources, type Finding, type Focus, type StoryId } from './content'
import type { BrainViewer } from './scene/viewer'

const UNITS = { hari: { days: 1, max: 365 }, bulan: { days: 30, max: 120 }, tahun: { days: 365, max: 30 } }
type Unit = keyof typeof UNITS
const STOPS: [number, Unit][] = [[1, 'hari'], [3, 'hari'], [7, 'hari'], [14, 'hari'], [1, 'bulan'], [2, 'bulan'], [3, 'bulan'], [6, 'bulan'], [9, 'bulan'], [1, 'tahun'], [2, 'tahun'], [3, 'tahun'], [5, 'tahun'], [10, 'tahun']]
const MAX_HOURS = 18
const WORDS_PER_MINUTE = 238
const WORDS_PER_BOOK = 60_000
/** Assumed length of one short video. Stated on the page. */
const SECONDS_PER_VIDEO = 30
/** Measured by WhistleOut: 70 MB in five minutes of TikTok on default settings. */
const SCROLL_MB_PER_HOUR = 840
/** Letters per word, with the space. One letter is one byte. */
const LETTERS_PER_WORD = 7
const TEXT_MB_PER_HOUR = (WORDS_PER_MINUTE * 60 * LETTERS_PER_WORD) / 1e6
/** Shorter habits show their total at once. There is little to guess about a few days. */
const GUESS_FROM_DAYS = 30

const input = { hours: 8, count: 1, unit: 'tahun' as Unit, limit: null as number | null }
/** Guesses come before answers. `seen` stays true once an answer has been shown, also after switching modes. */
const total = { seen: false, guess: 0, hours: 0 }
const recall = { seen: false, guess: 0 }

const SIDES: StoryId[] = ['scroll', 'reading']
const SIDE_NAME = { scroll: 'Doomscroll', reading: 'Membaca' }
const number = (n: number, digits = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: digits })
export const cite = (id?: string) => (id ? ` <a class="cite" href="${sources[id].url}" target="_blank" rel="noreferrer">${sources[id].label}</a>` : '')
const detail = (text?: string) => (text ? `<details><summary>Angka aslinya</summary><p>${text}</p></details>` : '')
export const finding = (f: Finding) => `<p class="para">${f.text}${cite(f.source)}</p>${f.limit ? `<p class="limit">${f.limit}</p>` : ''}${detail(f.detail)}`

const size = (mb: number) => (mb >= 1000 ? `${number(mb / 1000, 1)} GB` : mb >= 0.1 ? `${number(mb, mb < 10 ? 1 : 0)} MB` : `${number(mb * 1000)} KB`)
const scrolled = () => input.hours * SCROLL_MB_PER_HOUR
const read = () => input.hours * TEXT_MB_PER_HOUR
const days = () => input.count * UNITS[input.unit].days
const hours = () => input.hours * days()
const span = () => `${input.count} ${input.unit}`
/** The same, kept on one line. */
const spanHtml = () => span().replace(' ', '&nbsp;')
/** Hours won back under the chosen daily limit. */
const won = () => (input.hours - (input.limit ?? 0)) * days()
/** Whole days and nights, or hours while it is less than two days. */
const lost = (total: number) => (total < 48 ? `${number(total, 1)}&nbsp;jam` : `${number(total / 24)}&nbsp;hari`)
/** Illustrative curve: quick at first, flatter later. No study gives a real dose-response curve. */
const level = (total = hours()) => Math.min(1, Math.log1p(total / 12) / Math.log1p(20_000 / 12))
const perDay = (h: number) => (h < 1 ? `${h * 60} menit` : `${number(h, 1)} jam`)
const band = () => bands.find((b) => days() <= b.upTo)!

const pair = (halves: Record<StoryId, Side[]>) => `<div class="pair">${SIDES.map((side) => `
  <div class="${side}"><strong${halves[side][0].big ? ' class="big"' : ''}>${halves[side][0].big ?? SIDE_NAME[side]}</strong>${halves[side].map((s) => `<p>${s.text}${cite(s.source)}</p>`).join('')}</div>`).join('')}</div>`

/** A slider and one button. The button always works: without a guess it simply shows the answer. */
const guessBox = (id: string, question: string, hint: string) => `
  <div class="guess" id="${id}"><label for="${id}-value">${question}</label>
    <p class="limit">${hint}</p>
    <div class="dial"><input id="${id}-value" type="range" min="0" max="100" value="0" /><output for="${id}-value"></output></div>
    <button type="button" class="solid" data-reveal="${id}"></button></div>
  <p class="verdict" id="${id}-verdict" tabindex="-1"></p>`
const showGuess = (root: HTMLElement, id: string, value: number, max: number, unit: string) => {
  const slider = root.querySelector<HTMLInputElement>(`#${id}-value`)!
  slider.max = String(max)
  slider.value = String(value)
  slider.setAttribute('aria-valuetext', `${number(value)} ${unit}`)
  root.querySelector(`#${id} output`)!.textContent = value ? `${number(value)} ${unit}` : '?'
  root.querySelector(`#${id} button`)!.textContent = value ? 'Cek tebakanku' : 'Langsung lihat'
}

/** What the brains show while one part of the page is read. */
type Scene = { captions: () => [Caption, Caption]; memory?: boolean; flood?: boolean; foci?: Focus[]; limited?: boolean }

export function renderCompare(root: HTMLElement, viewer: () => BrainViewer | null, onChange: (captions: [Caption, Caption]) => void) {
  const scenes: Scene[] = [
    { flood: true, captions: () => [
      { title: size(scrolled()), lines: ['lewat dalam sehari', `Scroll ${number(input.hours, 1)} jam`], count: (share) => size(scrolled() * share) },
      { title: size(read()), lines: ['lewat dalam sehari', `Baca buku ${number(input.hours, 1)} jam`], count: (share) => size(read() * share) },
    ] },
    ...topics.map((t) => ({
      captions: (): [Caption, Caption] => t.guess && !recall.seen
        ? [{ title: recall.guess ? `${recall.guess}%` : '?', lines: ['tebakanmu', t.captions[0].lines[1]] }, { ...t.captions[1], title: '?' }]
        : t.captions,
      memory: !t.foci, foci: t.foci,
    })),
    { captions: () => band().captions, foci: topics.find((t) => t.id === 'fokus')!.foci },
    { captions: () => input.limit === null ? limits.captions
      : [{ title: lost(won()), lines: ['kembali jadi milikmu', `Scroll ${perDay(input.limit)} sehari`], without: true }, limits.captions[1]], limited: true },
  ]
  /** The part being read, or -1 while the visitor is still at the habit form. */
  let reading = -1
  const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!

  root.innerHTML = `
    <h1 id="title">Berapa banyak hidupmu habis buat scroll?</h1>
    <p class="lead">Sekali geser terasa sebentar. Isi kebiasaanmu, lalu tebak jumlahnya.</p>
    <form class="sentence" aria-label="Atur kebiasaan">
      Kalau kamu doomscroll
      <input id="hours" type="number" inputmode="decimal" min="0.5" max="${MAX_HOURS}" step="0.5" value="${input.hours}" aria-label="Jam per hari" />
      jam sehari selama
      <input id="count" type="number" inputmode="numeric" min="1" step="1" value="${input.count}" aria-label="Lama kebiasaan" />
      <select id="unit" aria-label="Satuan waktu">${Object.keys(UNITS).map((u) => `<option ${u === input.unit ? 'selected' : ''}>${u}</option>`).join('')}</select>
    </form>
    ${guessBox('days', 'Tebak: kalau digabung, berapa hari penuh habis buat scroll?', 'Satu hari penuh itu 24 jam, siang dan malam.')}
    <div aria-live="polite" class="after-days"><p class="lost" id="lost"></p><div class="pair" id="total"></div></div>
    <label class="slide after-days" for="stop">Coba geser waktunya<input id="stop" type="range" min="0" max="${STOPS.length - 1}" step="1" /></label>
    <details class="how after-days"><summary>Cara hitungnya</summary><p>Anggapan: satu video ${SECONDS_PER_VIDEO} detik, satu buku 60 ribu kata, kecepatan baca ${WORDS_PER_MINUTE} kata per menit.${cite('brysbaert')} Satu hari penuh dihitung 24 jam. Video pendek ${SCROLL_MB_PER_HOUR} MB per jam${cite('whistle')}, teks buku ${LETTERS_PER_WORD} huruf per kata termasuk spasi.</p></details>

    <h2>Yang berubah di kepalamu</h2>
    <p class="limit">Gulir terus, otak di gambar ikut bagian yang kamu baca. Area yang menyala sama di kedua otak, yang beda hasilnya.</p>
    <section class="row" id="banjir"><h3>${flood.name}</h3>
      <p class="para" id="sizes"></p>
      ${flood.story.map(finding).join('')}
      <p class="limit">${flood.limit}</p>
    </section>
    ${topics.map((t) => `
      <section class="row" id="${t.id}"><h3>${t.name}</h3>
        ${t.meaning.map((text) => finding({ text })).join('')}
        ${t.puzzle ? '<div id="puzzle" aria-live="polite"></div>' : ''}
        ${t.guess ? guessBox('recall', t.guess.question, t.guess.hint) : ''}
        <div${t.guess ? ' class="after-recall"' : ''}>${pair({ scroll: [t.scroll], reading: [t.reading] })}
          ${(t.guess?.why ?? []).map((text) => finding({ text })).join('')}
          <p class="limit">${t.limit}${cite(t.limitSource)}</p></div>
      </section>`).join('')}
    <section class="row" id="lama"></section>
    <section class="row" id="batas"><h3>${limits.name}</h3>
      <div id="saved" aria-live="polite"></div>
      ${limits.findings.map(finding).join('')}
      <p class="limit">${limits.film}</p>
      <p class="links">${limits.links.map((l) => `<a href="${l.url}" target="_blank" rel="noreferrer">${l.label}</a>`).join('')}</p>
    </section>
    <p class="note">Tebal jalur di gambar hanya ilustrasi: makin sering dipakai, makin tebal. Belum ada penelitian yang bisa menghitung "sekian jam sama dengan sekian perubahan".</p>`

  const showPuzzle = (answer: number | null) => {
    const puzzle = topics.find((t) => t.puzzle)!.puzzle!
    $('#puzzle').innerHTML = `
      <fieldset class="puzzle"><legend>${puzzle.question}</legend>
        ${puzzle.options.map((o, i) => `<button type="button" data-answer="${i}" aria-pressed="${answer === i}">${o}</button>`).join('')}
        ${answer === null ? '' : `<p><strong>${answer === puzzle.answer ? 'Benar.' : `Jawabannya ${puzzle.options[puzzle.answer].toLowerCase()}.`}</strong> ${puzzle.explain}</p>`}
      </fieldset>`
  }

  const caption = () => {
    const halves: [Caption, Caption] = scenes[reading]?.captions() ?? [
      { title: 'Kamu', lines: [`${number(input.hours, 1)} jam sehari, ${span()}`, 'Jalur hadiah menebal'] },
      { title: 'Pembaca buku', lines: ['Waktu yang sama', 'Jalur bahasa menebal'] },
    ]
    viewer()?.showProps(!halves[0].without, !halves[1].without)
    onChange(halves)
  }

  /** Under a daily limit the pathway of the habit thins out. Two hours is the limit in the study above that part. */
  const showHabit = (seconds?: number) => viewer()?.setHabit({
    reading: level(), scroll: level(scenes[reading]?.limited ? Math.min(input.hours, input.limit ?? 2) * days() : hours()),
  }, seconds)
  const showMemory = () => viewer()?.showMemory(!!scenes[reading]?.memory, recall.seen ? null : recall.guess)

  const showDays = () => {
    const actual = Math.round(hours() / 24), off = total.guess - actual
    root.querySelectorAll<HTMLElement>('.after-days').forEach((e) => (e.hidden = !total.seen))
    $('#days').hidden = total.seen
    if (!total.seen) showGuess(root, 'days', total.guess, days(), 'hari')
    // The guess was about the habit filled in at that moment.
    $('#days-verdict').hidden = !total.seen || !total.guess || total.hours !== hours()
    $('#days-verdict').textContent = `Tebakanmu ${number(total.guess)} hari, ${Math.abs(off) <= actual * 0.1 ? 'hampir tepat. Jumlah aslinya:'
      : off < 0 ? `kurang ${number(-off)} hari. Sekali geser cuma beberapa detik, jadi menumpuknya tidak terasa.` : `kelebihan ${number(off)} hari. Tapi aslinya tetap sebanyak ini:`}`
  }

  const showRecall = () => {
    const { answer, other } = topics.find((t) => t.guess)!.guess!, { guess } = recall
    $('.after-recall').hidden = !recall.seen
    $('#recall').hidden = recall.seen
    if (!recall.seen) showGuess(root, 'recall', guess, 100, 'benar')
    $('#recall-verdict').hidden = !recall.seen || !guess
    $('#recall-verdict').textContent = `Tebakanmu ${guess}, ${Math.abs(guess - answer) <= 4 ? `hampir tepat. Aslinya ${answer}.` : guess > answer ? `aslinya cuma ${answer}.` : `aslinya ${answer}.`} ${other}`
  }

  const showLimits = () => {
    const choices = limits.choices.filter((l) => l < input.hours)
    if (!choices.includes(input.limit!)) input.limit = null
    $('#saved').innerHTML = choices.length ? `
      <fieldset class="puzzle"><legend>${limits.question}</legend>
        ${choices.map((l) => `<button type="button" data-limit="${l}" aria-pressed="${l === input.limit}">${perDay(l)}</button>`).join('')}
      </fieldset>
      ${input.limit === null ? '' : `<p class="lost"><strong>${lost(won())}</strong> kembali jadi milikmu dalam ${spanHtml()}.</p><p class="para">${limits.how}</p>`}`
      : '<p class="lost">Kamu sudah di 30 menit sehari. Tinggal dijaga.</p>'
  }

  /** The brains follow the part being read, so the picture always shows the outcome under discussion. */
  const follow = () => {
    const all = [...root.querySelectorAll<HTMLElement>('.row')], end = root.scrollHeight - root.clientHeight
    // Each part takes over when it nears the top. Where the panel cannot scroll that far, the turns are squeezed into what is left.
    const natural = all.map((row) => row.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 90)
    const first = Math.min(natural[0], end * 0.25), last = Math.min(natural[natural.length - 1], end - 30)
    const share = (last - first) / (natural[natural.length - 1] - natural[0])
    const next = natural.filter((at) => root.scrollTop >= first + (at - natural[0]) * share).length - 1
    if (next === reading) return
    reading = next
    all.forEach((row, i) => row.classList.toggle('active', i === reading))
    showMemory()
    viewer()?.showFlood(!!scenes[reading]?.flood)
    viewer()?.showCase(scenes[reading]?.foci ?? null)
    showHabit(1.4)
    caption()
  }

  const update = (seconds?: number) => {
    if (days() < GUESS_FROM_DAYS) total.seen = true
    total.guess = total.seen ? total.guess : Math.min(total.guess, days())
    showLimits()
    showDays()
    showHabit(seconds)
    caption()
    const nearest = STOPS.map(([n, u]) => Math.abs(Math.log(n * UNITS[u].days) - Math.log(days())))
    const slider = $<HTMLInputElement>('#stop')
    slider.value = String(nearest.indexOf(Math.min(...nearest)))
    slider.setAttribute('aria-valuetext', span())
    $<HTMLInputElement>('#count').max = String(UNITS[input.unit].max)
    const books = (hours() * 60 * WORDS_PER_MINUTE) / WORDS_PER_BOOK
    $('#lost').innerHTML = `<strong>${lost(hours())}</strong> ${hours() < 48 ? '' : 'penuh, siang dan malam, '}habis buat menggeser layar.`
    $('#total').innerHTML = `
      <div class="scroll"><strong>${number((hours() * 3600) / SECONDS_PER_VIDEO)}</strong><p>video lewat dalam ${spanHtml()}</p></div>
      <div class="reading"><strong>${books < 1 ? `${number(books * 100)}%` : number(books)}</strong><p>${books < 1 ? 'dari satu buku' : 'buku'} yang bisa selesai dengan waktu itu</p></div>`
    $('#sizes').innerHTML = `Scroll ${number(input.hours, 1)} jam, sekitar <strong>${size(scrolled())}</strong> video lewat di depan matamu hari itu.${cite('whistle')} Kalau waktunya dipakai baca buku, yang lewat cuma sekitar <strong>${size(read())}</strong> teks. Bedanya ribuan kali lipat.`
    const b = band()
    $('#lama').innerHTML = `<h3>Kalau diteruskan ${spanHtml()}</h3>
      <p class="para">Penelitian yang paling dekat dengan ${b.name}:</p>
      ${pair({ scroll: b.scroll, reading: [b.reading] })}<p class="limit">${b.limit}</p>`
  }

  const commit = () => {
    const hoursField = $<HTMLInputElement>('#hours'), countField = $<HTMLInputElement>('#count')
    const clamp = (field: HTMLInputElement, max: number, fallback: number) => {
      const value = field.valueAsNumber
      return Number.isFinite(value) && value > 0 ? Math.min(max, Math.max(Number(field.min), value)) : fallback
    }
    input.unit = $<HTMLSelectElement>('#unit').value as Unit
    input.hours = clamp(hoursField, MAX_HOURS, input.hours)
    input.count = Math.round(clamp(countField, UNITS[input.unit].max, input.count))
    hoursField.value = String(input.hours)
    countField.value = String(input.count)
    update()
  }

  const listeners = new AbortController(), { signal } = listeners
  root.addEventListener('scroll', follow, { signal, passive: true })
  root.addEventListener('submit', (e) => { e.preventDefault(); commit() }, { signal })
  root.addEventListener('change', (e) => (e.target as HTMLElement).closest('form') && commit(), { signal })
  root.addEventListener('input', (e) => {
    const slider = e.target as HTMLInputElement
    if (slider.id === 'days-value') {
      total.guess = Number(slider.value)
      showDays()
    }
    if (slider.id === 'recall-value') {
      recall.guess = Number(slider.value)
      showRecall()
      if (scenes[reading]?.memory) showMemory()
      caption()
    }
    if (slider.id !== 'stop') return
    ;[input.count, input.unit] = STOPS[Number(slider.value)]
    $<HTMLInputElement>('#count').value = String(input.count)
    $<HTMLSelectElement>('#unit').value = input.unit
    update()
  }, { signal })
  root.addEventListener('click', (e) => {
    const { answer, limit, reveal } = (e.target as HTMLElement).closest('button')?.dataset ?? {}
    if (answer) {
      showPuzzle(Number(answer))
      $(`[data-answer="${answer}"]`).focus()
    }
    if (limit) {
      input.limit = Number(limit)
      showLimits()
      showHabit(1.4)
      caption()
      $(`[data-limit="${limit}"]`).focus()
    }
    if (reveal === 'days') {
      Object.assign(total, { seen: true, hours: hours() })
      showDays()
    }
    if (reveal === 'recall') {
      recall.seen = true
      showRecall()
      if (scenes[reading]?.memory) showMemory()
      caption()
    }
    if (reveal) {
      // The button is gone now, so the eye and the keyboard go on from the answer.
      const verdict = $(`#${reveal}-verdict`), result = verdict.hidden ? $(`.after-${reveal}`) : verdict
      ;(verdict.hidden ? root : verdict).focus({ preventScroll: true })
      const top = root.scrollTop + result.getBoundingClientRect().top - root.getBoundingClientRect().top - 16
      root.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
  }, { signal })
  showPuzzle(null)
  showRecall()
  viewer()?.showMemory(false)
  viewer()?.showFlood(false)
  viewer()?.showCase(null)
  update(2.2)
  return () => listeners.abort()
}
