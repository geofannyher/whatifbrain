// Clicks through every control in one viewport and saves screenshots. Needs the dev server and Google Chrome.
// Usage: npm run check -- <hp|kecil|desktop|kurang-gerak> [outdir] [url]
// Set CHROME_PATH when Chrome is not in its usual place.
import fs from 'node:fs'
import os from 'node:os'
import puppeteer from 'puppeteer-core'
const [name = 'hp', out = `${os.tmpdir()}/whatifbrain`, url = 'http://localhost:5199/'] = process.argv.slice(2)
const phone = { deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const sizes = { hp: { width: 390, height: 844, ...phone }, kecil: { width: 320, height: 568, ...phone }, desktop: { width: 1440, height: 860 }, 'kurang-gerak': { width: 390, height: 844, ...phone } }
if (!sizes[name]) throw new Error(`Unknown viewport "${name}". Choose from: ${Object.keys(sizes).join(', ')}`)
fs.mkdirSync(out, { recursive: true })
const browser = await puppeteer.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
})
const page = await browser.newPage()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let failed = 0
const check = (label, ok, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} [${name}] ${label} ${extra}`) }
const problems = []
page.on('console', (m) => ['error', 'warn'].includes(m.type()) && problems.push(m.text().slice(0, 300)))
page.on('pageerror', (e) => problems.push(e.message))
await page.setViewport(sizes[name])
if (name === 'kurang-gerak') await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
await page.goto(url)
await page.waitForSelector('body.ready', { timeout: 20000 })
await wait(1200)
const shot = (s) => page.screenshot({ path: `${out}/${name}-${s}.png` })
const press = (s) => page.$eval(s, (e) => e.click())
const text = (s) => page.$eval(s, (e) => e.textContent)
const left = () => page.$eval('#halves .scroll', (e) => e.innerText), right = () => page.$eval('#halves .reading', (e) => e.innerText)
const slide = (s, v) => page.$eval(s, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) }, v)
const shown = (s) => page.$eval(s, (e) => e.offsetParent !== null)
const inPanel = (s) => page.evaluate((s) => { const [a, b] = [s, '#copy'].map((q) => document.querySelector(q).getBoundingClientRect()); return a.top >= b.top && a.bottom <= b.bottom }, s)
await wait(1800); await shot('awal')
check('opens on compare with the total still hidden', await page.evaluate(() => document.body.dataset.mode === 'compare' && document.querySelector('#modes input').value === 'compare') && !(await shown('#lost')) && !(await shown('#stop')) && (await text('[data-reveal=days]')) === 'Langsung lihat')
await slide('#days-value', 60)
check('the guess is shown on the slider', (await text('#days output')) === '60 hari' && (await text('[data-reveal=days]')) === 'Cek tebakanku' && !(await shown('#lost')))
await page.click('[data-reveal=days]'); await wait(900); await shot('tebakan-hari')
check('the guess is compared with 122 days, in view', (await text('#days-verdict')).startsWith('Tebakanmu 60 hari, kurang 62 hari') && (await text('#lost')).includes('122') && await inPanel('#days-verdict') && await inPanel('#lost') && !(await shown('#days')))
await page.click('#modes label:has([value=explore])'); await wait(1700); await shot('jelajah')
check('logo in header and tab', await page.evaluate(async () => document.querySelector('.brand img').naturalWidth > 0 && (await Promise.all([...document.querySelectorAll('link[rel*=icon]')].map(async (l) => (await fetch(l.href)).headers.get('content-type').startsWith('image/')))).join() === 'true,true,true'))
check('loading screen is gone', await page.evaluate(() => !document.body.classList.contains('loading') && getComputedStyle(document.querySelector('#loader')).visibility === 'hidden'))
check('name', await page.evaluate(() => document.title.startsWith('whatifbrain') && document.querySelector('.brand').textContent === 'whatifbrain'))
for (const id of await page.$$eval('[data-region]', (b) => b.map((x) => x.dataset.region))) {
  await press(`[data-region=${id}]`)
  check(`region ${id}`, await page.$eval(`[data-region=${id}]`, (b) => b.getAttribute('aria-pressed') === 'true' && document.querySelector('.lead strong') !== null))
}
await press('[data-region=broca]'); await wait(1800); await shot('broca')
await press('[data-region=broca]')
const box = await page.$eval('#stage', (e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height * 0.42] })
await page.mouse.click(...box); await wait(300)
check('tap on brain picks a region', await page.$eval('.lead', (e) => e.querySelector('strong')?.textContent ?? '').then((t) => (console.log('  tapped:', t), t !== '')))
for (const mode of ['reading', 'scroll']) {
  await page.click(`#modes label:has([value=${mode}])`); await wait(name === 'kurang-gerak' ? 500 : 5600)
  check(`mode ${mode}`, await page.evaluate((m) => document.body.dataset.mode === m, mode))
  await shot(mode)
  const markers = await page.$$eval('.marker:not([hidden])', (b) => b.map((x) => { const r = x.getBoundingClientRect(); return [x.dataset.marker, Math.round(r.x + 22), Math.round(r.y + 22)] }))
  const s = await page.$eval('#stage', (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom] })
  check(`${mode} markers inside stage`, markers.length >= 4 && markers.every(([, x, y]) => x > s[0] && x < s[2] && y > s[1] && y < s[3]), JSON.stringify(markers))
  await press('.marker[data-marker="2"]'); await wait(600)
  check(`${mode} marker opens step 3`, await page.$eval('#step-2', (e) => !e.hidden))
  await shot(`${mode}-langkah3`)
  await press('[data-step="3"]')
  check(`${mode} list opens step 4 only`, await page.$$eval('.steps p:not([hidden])', (p) => p.length === 1 && p[0].id === 'step-3'))
  check(`${mode} no sideways overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#copy').scrollWidth <= document.querySelector('#copy').clientWidth))
}
check('doomscroll has no technical numbers', await page.evaluate(() => document.body.dataset.mode === 'scroll' && !document.querySelector('#copy details') && !/r = |p = /.test(document.querySelector('#copy').textContent)))
check('story button leads to compare', await page.$eval('[data-go]', (b) => (b.click(), document.body.dataset.mode === 'compare'))); await wait(3000)
check('mode compare', await page.evaluate(() => document.body.dataset.mode === 'compare' && !document.querySelector('#halves').hidden && !document.querySelector('.marker:not([hidden])')))
await shot('compare')
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#copy').scrollWidth <= document.querySelector('#copy').clientWidth)
check('starts at 8 h for 1 year: 350.400 videos or 695 books', /350\.400.*695/s.test(await text('#total')) && (await left()).includes('8 jam sehari, 1 tahun') && await page.evaluate(() => ['#hours', '#count', '#unit'].map((s) => document.querySelector(s).value).join() === '8,1,tahun'))
check('days lost, and the answer stays after switching modes', (await text('#lost')).includes('122') && await shown('#lost'), (await text('#lost')).trim())
check('one page without tabs or number folds', await page.evaluate(() => !document.querySelector('[data-view], [data-situation], [data-stopped]') && !/p = |r = |Angka aslinya/.test(document.querySelector('#copy').textContent)))
const type = async (s, v) => { await page.$eval(s, (e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })) }, v) }
await type('#hours', '5.5'); await type('#unit', 'tahun'); await type('#count', '2')
check('5.5 h for 2 years is 481.800 videos', (await text('#total')).includes('481.800') && (await left()).includes('5,5 jam sehari, 2 tahun'), (await left()).replaceAll('\n', ', '))
check('the old guess goes away with a new habit', !(await shown('#days-verdict')))
await type('#hours', '99'); check('hours are capped at 18', (await page.$eval('#hours', (e) => e.value)) === '18')
await type('#hours', ''); check('empty hours keep the last value', (await page.$eval('#hours', (e) => e.value)) === '18')
await type('#hours', '-4'); check('negative hours are refused', (await page.$eval('#hours', (e) => e.value)) === '18')
await type('#hours', '1'); await type('#unit', 'hari'); await type('#count', '1')
check('one hour is a share of a book', (await text('#total')).includes('24%') && (await text('#lost')).includes('1\u00a0jam'))
await type('#hours', '0.5'); check('already at the limit', (await text('#saved')).includes('Tinggal dijaga'))
await type('#hours', '8')
const bands = []
for (const at of [0, 3, 7, 13, 9]) {
  await page.$eval('#stop', (e, i) => { e.value = i; e.dispatchEvent(new Event('input', { bubbles: true })) }, at)
  bands.push(await text('#lama'))
}
check('research follows the four time ranges', new Set(bands.slice(0, 4).map((b) => b.split('dengan ')[1].slice(0, 14))).size === 4 && bands[4].includes('8.324 anak'))
await page.$eval('#copy', (e) => (e.scrollTop = e.querySelector('#banjir').offsetTop - 60)); await wait(name === 'kurang-gerak' ? 700 : 3500); await shot('banjir-tengah'); await wait(name === 'kurang-gerak' ? 0 : 8500); await shot('banjir')
check('flood counts to the daily sizes', (await left()).startsWith('6,7 GB') && (await right()).startsWith('0,8 MB') && (await text('#sizes')).includes('6,7 GB'), (await left()).split('\n')[0] + ' / ' + (await right()).split('\n')[0])
await page.$eval('#copy', (e) => (e.scrollTop = e.querySelector('#ingat').offsetTop - e.offsetTop - 60)); await wait(1800)
check('memory answer waits for a guess', !(await shown('.after-recall')) && (await left()).startsWith('?') && (await right()).startsWith('?'))
await slide('#recall-value', 70); await wait(300); await shot('tebakan-ingatan')
check('left brains show the guess', (await left()).startsWith('70%') && (await right()).startsWith('?'))
await press('[data-reveal=recall]'); await wait(name === 'kurang-gerak' ? 700 : 9500); await shot('kelompok')
check('the guess is compared with 43', (await text('#recall-verdict')).startsWith('Tebakanmu 70, aslinya cuma 43.') && await inPanel('#recall-verdict'))
check('memory study shows its two groups', /43%[\s\S]*Grup video pendek/.test(await left()) && /66%[\s\S]*Grup video utuh/.test(await right()))
const outcomes = []
for (let at = 0; at <= 80; at++) {
  await page.$eval('#copy', (e, at) => (e.scrollTop = ((e.scrollHeight - e.clientHeight) * at) / 80), at); await wait(40)
  const now = `${(await left()).split('\n')[0]} / ${(await right()).split('\n')[0]}`.replace(/^[\d.,]+ [GMK]B \/ [\d.,]+ [MK]B$/, 'Banjir')
  if (now === outcomes.at(-1)) continue
  outcomes.push(now); await wait(650); await shot(`bagian${outcomes.length - 1}`)
}
check('brains follow every part in order', outcomes.join(', ') === 'Kamu / Pembaca buku, Banjir, 43% / 66%, 2,41 dari 3 / 2,70 dari 3, Lebih sering / Lebih jarang, Lebih sering gagal / Belum diuji, Pilih sekarang / Belum diuji, Lebih rendah / Lebih tinggi, Menurun / Lebih terjaga, Membaik / Pembaca buku', outcomes.join(', '))
await press('[data-answer="0"]'); check('wrong answer is explained', (await text('#puzzle')).includes('Jawabannya hari ke-47'))
await press('[data-answer="1"]'); check('right answer is confirmed', (await text('#puzzle')).includes('Benar.'))
await page.$eval('#copy', (e) => (e.scrollTop = e.scrollHeight)); await wait(300)
await press('[data-limit="0.5"]'); await wait(1600); await shot('batas')
check('a chosen limit wins days back', (await text('#saved')).includes('114') && (await left()).startsWith('114') && await page.$eval('[data-limit="0.5"]', (b) => b.getAttribute('aria-pressed') === 'true'), (await left()).replaceAll('\n', ', '))
check('compare has no sideways overflow', await fits())
await page.$eval('#copy', (e) => (e.scrollTop = 0)); await wait(300)
check('scrolling back shows the habit again', (await left()).startsWith('Kamu'))
await press('.how summary'); check('calculation opens', await page.$eval('.how', (d) => d.open))
// Two pictures 700 ms apart: empty when identical, otherwise how much changed and where (device pixels).
const moved = async () => {
  const a = await page.screenshot({ encoding: 'base64' }); await wait(700)
  const b = await page.screenshot({ encoding: 'base64' })
  return a === b ? '' : page.evaluate(async (shots) => {
    const [p, q] = await Promise.all(shots.map(async (s) => {
      const m = new Image(); m.src = `data:image/png;base64,${s}`; await m.decode()
      const g = Object.assign(document.createElement('canvas'), { width: m.width, height: m.height }).getContext('2d')
      g.drawImage(m, 0, 0); return g.getImageData(0, 0, m.width, m.height)
    }))
    let n = 0, max = 0, x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0
    for (let i = 0; i < p.data.length; i++) {
      const v = Math.abs(p.data[i] - q.data[i]); if (!v) continue
      const at = i >> 2, x = at % p.width, y = Math.floor(at / p.width)
      n++; max = Math.max(max, v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    return `${n} values changed by up to ${max}, x ${x0}-${x1}, y ${y0}-${y1}`
  }, [a, b])
}
if (name === 'kurang-gerak') {
  const change = await moved()
  check('reduced motion is still', !change && (await page.$eval('#motion', (b) => b.hidden)), change)
} else {
  await press('#motion'); await wait(2200) // lets the last scroll-driven transition finish
  const change = await moved()
  check('pause stops motion', !change && (await page.$eval('#motion', (b) => b.textContent === 'Putar gerakan')), change)
  await press('#motion'); await wait(500)
  check('play resumes', (await moved()) !== '')
}
await press('#open-sources'); await wait(200); await shot('sumber')
check('sources open', await page.$eval('#sources', (d) => d.open && d.querySelectorAll('li a').length === 28))
await page.keyboard.press('Escape'); check('Escape closes sources', await page.$eval('#sources', (d) => !d.open))
await page.$eval('#modes input:checked', (e) => e.focus()); await page.keyboard.press('ArrowRight')
check('arrow key changes mode', await page.evaluate(() => document.body.dataset.mode === 'scroll'))
await page.click('#modes label:has([value=explore])'); await wait(1700)
check('back to explore', await page.evaluate(() => document.body.dataset.mode === 'explore' && !document.querySelector('.marker:not([hidden])')))
await shot('kembali')
check('no console problems', problems.length === 0, problems.join(' | '))
console.log(`Screenshots: ${out}`)
await Promise.race([browser.close(), wait(3000)])
browser.process()?.kill()
process.exit(failed ? 1 : 0)
