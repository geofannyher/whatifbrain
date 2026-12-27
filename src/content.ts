export type StoryId = 'reading' | 'scroll'
export type ModeId = StoryId | 'explore' | 'compare'

export type Region = { id: string; name: string; text: string; parts: string[]; view: [azimuth: number, polar: number] }

/** `at` is an approximate MNI coordinate in mm: -x left, +y front, +z up. */
export type Focus = { step: number; at: [number, number, number]; radius: number; marker?: boolean }
export type Path = { from: number; to: number; bulge: number }
/** `name` says it in everyday words, `term` gives the anatomical name and where it is. */
export type Step = { name: string; term: string; text: string; source?: string }
/** `text` must be readable without statistics. Numbers and jargon belong in `detail`, which starts folded. */
export type Finding = { text: string; limit?: string; detail?: string; source?: string }
export type Story = {
  title: string
  gist: string
  steps: Step[]
  repeatTitle: string
  repeat: Finding[]
  note: string
  foci: Focus[]
  paths: Path[]
  view: [azimuth: number, polar: number]
  /** Pulse speed. Illustrative only, not a measured firing rate. */
  tempo: number
}

const both = (name: string) => [`${name}_L`, `${name}_R`]

export const regions: Region[] = [
  { id: 'prefrontal', name: 'Prefrontal', text: 'Merencanakan, menimbang pilihan, dan menahan dorongan.', parts: [...both('sfg'), ...both('mfg'), 'orbital'], view: [28, 66] },
  { id: 'broca', name: 'Area Broca', text: 'Menyusun kalimat dan ucapan, terutama di bagian belakang lipatan ini. Pada kebanyakan orang ada di sisi kiri.', parts: ['ifg_L'], view: [68, 80] },
  { id: 'motor', name: 'Motorik', text: 'Mengirim perintah gerak ke otot, termasuk jempol yang menggeser layar.', parts: both('precentral'), view: [70, 58] },
  { id: 'parietal', name: 'Parietal', text: 'Menggabungkan sentuhan, posisi tubuh, dan arah perhatian.', parts: [...both('postcentral'), ...both('spl'), ...both('supramarginal'), ...both('angular')], view: [125, 58] },
  { id: 'temporal', name: 'Temporal', text: 'Mengolah suara, bahasa, dan mengenali benda atau wajah.', parts: [...both('stg'), ...both('mtg'), ...both('itg'), ...both('fusiform')], view: [88, 96] },
  { id: 'occipital', name: 'Oksipital', text: 'Pusat penglihatan. Semua yang kamu lihat mampir ke sini dulu.', parts: both('occipital'), view: [152, 78] },
  { id: 'cerebellum', name: 'Otak kecil', text: 'Menjaga gerakan tetap halus dan tepat waktu.', parts: ['cerebellum'], view: [140, 100] },
]

export const stories: Record<StoryId, Story> = {
  reading: {
    title: 'Dari bentuk, jadi kata, jadi makna.',
    gist: 'Alurnya dari belakang ke depan, di sisi kiri otak. Yang banyak bekerja adalah bagian bahasa.',
    steps: [
      { name: 'Menangkap bentuk', term: 'Korteks visual, paling belakang', text: 'Garis dan lengkung di halaman masuk dulu ke sini. Belum ada kata, baru bentuk.' },
      { name: 'Mengenali kata', term: 'Area bentuk kata, bawah kiri', text: 'Bagian ini makin peka terhadap tulisan setelah orang belajar membaca, bahkan kalau belajarnya saat dewasa.', source: 'dehaene' },
      { name: 'Memberi arti', term: 'Wernicke dan girus angular, samping kiri', text: 'Kata disambungkan dengan bunyi dan maknanya.' },
      { name: 'Merangkai kalimat', term: 'Area Broca, depan kiri', text: 'Kata-kata disusun jadi kalimat, termasuk suara yang kamu dengar di dalam hati.' },
    ],
    repeatTitle: 'Dampaknya kalau rajin',
    repeat: [
      { text: 'Orang yang sering membaca untuk kesenangan cenderung lebih paham bacaan dan lebih kaya bahasa. Kaitannya makin kuat di jenjang sekolah yang lebih tinggi.', limit: 'Berlaku dua arah: orang yang jago membaca juga jadi lebih sering membaca.', detail: 'Gabungan 99 studi, 7.669 peserta, dari balita sampai mahasiswa. Kebiasaan membaca menjelaskan 12% perbedaan kemampuan bahasa lisan di usia TK, dan 34% di usia kuliah.', source: 'mol' },
      { text: 'Pada anak yang kesulitan membaca, latihan rutin membuat "kabel" penghubung antarbagian otaknya lebih baik.', limit: 'Belum tentu sama pada orang dewasa.', detail: 'Anak 8 sampai 10 tahun, 100 jam latihan intensif. Kabel yang dimaksud adalah materi putih (white matter).', source: 'keller' },
    ],
    note: 'Bahasa biasanya lebih dominan di sisi kiri, jadi sisi itu yang ditampilkan. Di otak asli, tahap-tahap ini saling tumpang tindih, bukan antre satu per satu.',
    foci: [
      { step: 0, at: [-20, -96, -2], radius: 20, marker: true },
      { step: 0, at: [20, -96, -2], radius: 18 },
      { step: 1, at: [-44, -57, -13], radius: 14, marker: true },
      { step: 2, at: [-58, -42, 12], radius: 17, marker: true },
      { step: 2, at: [-48, -62, 30], radius: 16 },
      { step: 3, at: [-52, 18, 16], radius: 18, marker: true },
    ],
    paths: [
      { from: 0, to: 2, bulge: 0.1 }, { from: 1, to: 2, bulge: -0.25 }, { from: 2, to: 3, bulge: 0.1 },
      { from: 2, to: 4, bulge: 0.12 }, { from: 3, to: 5, bulge: 0.12 }, { from: 4, to: 5, bulge: 0.22 },
    ],
    view: [126, 76],
    tempo: 0.32,
  },
  scroll: {
    title: 'Tiap geser adalah tebakan: video berikutnya seru atau tidak?',
    gist: 'Yang disorot di sini ada di bagian dalam otak: sistem hadiah, yang peka terhadap kejutan.',
    steps: [
      { name: 'Menangkap gambar', term: 'Korteks visual, paling belakang', text: 'Gambar bergerak masuk ke sini, sama seperti saat menonton apa pun.' },
      { name: 'Mengirim dopamine', term: 'VTA, di tengah bawah', text: 'Lebih aktif saat videonya dipilihkan sesuai seleramu, dibanding video yang tidak disesuaikan.', source: 'su' },
      { name: 'Menilai kejutan', term: 'Nucleus accumbens, bagian dalam depan', text: 'Dopamine sampai di sini. Sinyalnya menandai hasil yang meleset dari dugaan, jadi bukan sekadar "zat senang".', source: 'schultz' },
      { name: 'Hanyut ke pikiran sendiri', term: 'Jaringan mode default, depan dan belakang', text: 'Sering dikaitkan dengan melamun dan memikirkan diri sendiri. Sebagian ikut lebih aktif saat videonya cocok denganmu.', source: 'su' },
    ],
    repeatTitle: 'Dampaknya kalau jadi kebiasaan',
    repeat: [
      { text: 'Orang yang makin banyak menonton video pendek cenderung makin sulit fokus dan makin sulit menahan diri.', limit: 'Ini hubungan, belum tentu penyebab. Bisa juga orang yang sulit fokus memang lebih suka video pendek.', source: 'nguyen' },
      { text: 'Kalau isinya berita buruk, 2 sampai 4 menit saja sudah menurunkan suasana hati saat itu.', limit: 'Diuji dengan berita COVID-19. Kabar tentang kebaikan orang tidak memberi efek yang sama.', source: 'buchanan' },
      { text: 'Orang dengan gejala kecanduan video pendek cenderung kurang takut rugi saat harus memilih.', limit: 'Baru satu studi, dan juga berupa hubungan.', source: 'liu' },
    ],
    note: 'Menyala bukan berarti rusak. Jalur dopamine yang sama juga dipakai saat belajar hal baru. Di studi yang sama, sebagian area perencana di depan ikut lebih aktif, bukan mati.',
    foci: [
      { step: 0, at: [-20, -96, -2], radius: 20, marker: true },
      { step: 0, at: [20, -96, -2], radius: 20 },
      { step: 1, at: [0, -16, -14], radius: 9, marker: true },
      { step: 2, at: [-10, 12, -8], radius: 9, marker: true },
      { step: 2, at: [10, 12, -8], radius: 9 },
      { step: 3, at: [-4, 54, 14], radius: 20, marker: true },
      { step: 3, at: [-4, -54, 30], radius: 18, marker: true },
    ],
    paths: [
      { from: 2, to: 3, bulge: -0.12 }, { from: 2, to: 4, bulge: -0.12 }, { from: 2, to: 5, bulge: -0.3 },
      { from: 0, to: 6, bulge: 0.1 }, { from: 1, to: 6, bulge: 0.1 }, { from: 6, to: 5, bulge: 0.2 },
    ],
    view: [126, 76],
    tempo: 0.75,
  },
}

/** Checked against the abstracts. Read in full or searched in full text: Jiang & Ma 2024, Wei 2026, Nivins 2026. WhistleOut is known only from search results quoting it. */
export const sources: Record<string, { label: string; title: string; where: string; url: string }> = {
  dehaene: { label: 'Dehaene 2010', title: 'How learning to read changes the cortical networks for vision and language', where: 'Dehaene dkk., Science, 2010', url: 'https://doi.org/10.1126/science.1194140' },
  keller: { label: 'Keller & Just 2009', title: 'Altering cortical connectivity: remediation-induced changes in the white matter of poor readers', where: 'Keller & Just, Neuron, 2009', url: 'https://doi.org/10.1016/j.neuron.2009.10.018' },
  schultz: { label: 'Schultz 1997', title: 'A neural substrate of prediction and reward', where: 'Schultz, Dayan & Montague, Science, 1997', url: 'https://doi.org/10.1126/science.275.5306.1593' },
  su: { label: 'Su 2021', title: 'Viewing personalized video clips recommended by TikTok activates default mode network and ventral tegmental area', where: 'Su dkk., NeuroImage, 2021', url: 'https://doi.org/10.1016/j.neuroimage.2021.118136' },
  nguyen: { label: 'Nguyen 2025', title: 'Feeds, feelings, and focus: A systematic review and meta-analysis examining the cognitive and mental health correlates of short-form video use', where: 'Nguyen dkk., Psychological Bulletin, 2025', url: 'https://doi.org/10.1037/bul0000498' },
  liu: { label: 'Liu 2025', title: 'Loss aversion and evidence accumulation in short-video addiction: A behavioral and neuroimaging investigation', where: 'Liu dkk., NeuroImage, 2025', url: 'https://doi.org/10.1016/j.neuroimage.2025.121250' },
  jiang: { label: 'Jiang & Ma 2024', title: 'Swiping more, thinking less: Using TikTok hinders analytic thinking', where: 'Jiang & Ma, Cyberpsychology, 2024', url: 'https://doi.org/10.5817/CP2024-3-1' },
  castelo: { label: 'Castelo 2025', title: 'Blocking mobile internet on smartphones improves sustained attention, mental health, and subjective well-being', where: 'Castelo dkk., PNAS Nexus, 2025', url: 'https://doi.org/10.1093/pnasnexus/pgaf017' },
  chiossi: { label: 'Chiossi 2023', title: 'Short-Form Videos Degrade Our Capacity to Retain Intentions: Effect of Context Switching On Prospective Memory', where: 'Chiossi dkk., CHI, 2023', url: 'https://doi.org/10.1145/3544548.3580778' },
  otto: { label: 'Otto 2025', title: 'Should educators be concerned? The impact of short videos on rational thinking and learning: A comparative analysis', where: 'Otto, Computers & Education, 2025', url: 'https://doi.org/10.1016/j.compedu.2025.105330' },
  wilmer: { label: 'Wilmer & Chein 2016', title: 'Mobile technology habits: patterns of association among device usage, intertemporal preference, impulse control, and reward sensitivity', where: 'Wilmer & Chein, Psychonomic Bulletin & Review, 2016', url: 'https://doi.org/10.3758/s13423-016-1011-z' },
  berns: { label: 'Berns 2013', title: 'Short- and long-term effects of a novel on connectivity in the brain', where: 'Berns dkk., Brain Connectivity, 2013', url: 'https://doi.org/10.1089/brain.2013.0166' },
  sun: { label: 'Sun 2023', title: 'Early-initiated childhood reading for pleasure: associations with better cognitive performance, mental well-being and brain structure in young adolescence', where: 'Sun dkk., Psychological Medicine, 2023', url: 'https://doi.org/10.1017/S0033291723001381' },
  chang: { label: 'Chang 2021', title: 'Reading activity prevents long-term decline in cognitive function in older people: evidence from a 14-year longitudinal study', where: 'Chang dkk., International Psychogeriatrics, 2021', url: 'https://doi.org/10.1017/S1041610220000812' },
  brysbaert: { label: 'Brysbaert 2019', title: 'How many words do we read per minute? A review and meta-analysis of reading rate', where: 'Brysbaert, Journal of Memory and Language, 2019', url: 'https://doi.org/10.1016/j.jml.2019.104047' },
  wei: { label: 'Wei 2026', title: 'Fragmented learning from short videos modulates neural activity and connectivity during memory retrieval', where: 'Wei dkk., npj Science of Learning, 2026', url: 'https://doi.org/10.1038/s41539-025-00399-y' },
  weilearn: { label: 'Wei 2026b', title: 'Learning via short videos impairs memory accuracy and reduces brain synchrony', where: 'Wei dkk., Communications Psychology, 2026', url: 'https://doi.org/10.1038/s44271-026-00476-x' },
  mol: { label: 'Mol & Bus 2011', title: 'To read or not to read: a meta-analysis of print exposure from infancy to early adulthood', where: 'Mol & Bus, Psychological Bulletin, 2011', url: 'https://doi.org/10.1037/a0021890' },
  buchanan: { label: 'Buchanan 2021', title: 'Brief exposure to social media during the COVID-19 pandemic: Doom-scrolling has negative emotional consequences, but kindness-scrolling does not', where: 'Buchanan dkk., PLoS ONE, 2021', url: 'https://doi.org/10.1371/journal.pone.0257728' },
  short: { label: 'UC San Diego 2013', title: 'U.S. Media Consumption to Rise to 15.5 Hours a Day, Per Person, by 2015', where: 'Ringkasan laporan "How Much Media?" oleh James Short, UC San Diego, 2013', url: 'https://today.ucsd.edu/story/u.s._media_consumption_to_rise_to_15.5_hours_a_day_per_person_by_2015' },
  cowan: { label: 'Cowan 2001', title: 'The magical number 4 in short-term memory: A reconsideration of mental storage capacity', where: 'Cowan, Behavioral and Brain Sciences, 2001', url: 'https://doi.org/10.1017/S0140525X01003922' },
  nivins: { label: 'Nivins 2026', title: 'Digital Media, Genetics, and Risk for ADHD Symptoms in Children: A Longitudinal Study', where: 'Nivins dkk., Pediatrics Open Science, 2026', url: 'https://doi.org/10.1542/pedsos.2025-000922' },
  nagata: { label: 'Nagata 2026', title: 'Problematic Social Media Use Trajectories Are Linked With Lower Cognitive Performance in Adolescents', where: 'Nagata dkk., American Journal of Preventive Medicine, 2026', url: 'https://doi.org/10.1016/j.amepre.2026.108509' },
  li: { label: 'Li 2026', title: 'Associations between adolescent problematic short-form video use and academic engagement: Longitudinal and network analysis', where: 'Li dkk., Journal of Research on Adolescence, 2026', url: 'https://doi.org/10.1111/jora.70210' },
  dong: { label: 'Dong 2026', title: 'Algorithmic short-video music consumption and academic related functions: a three-wave longitudinal study of university students', where: 'Dong dkk., Frontiers in Psychology, 2026', url: 'https://doi.org/10.3389/fpsyg.2026.1907189' },
  pieh: { label: 'Pieh 2025', title: 'Smartphone screen time reduction improves mental health: a randomized controlled trial', where: 'Pieh dkk., BMC Medicine, 2025', url: 'https://doi.org/10.1186/s12916-025-03944-z' },
  hunt: { label: 'Hunt 2018', title: 'No More FOMO: Limiting Social Media Decreases Loneliness and Depression', where: 'Hunt dkk., Journal of Social and Clinical Psychology, 2018', url: 'https://doi.org/10.1521/jscp.2018.37.10.751' },
  whistle: { label: 'WhistleOut', title: 'How much data does TikTok use?', where: 'Uji pemakaian data oleh WhistleOut Australia, bukan penelitian ilmiah', url: 'https://www.whistleout.com.au/MobilePhones/Guides/How-much-data-does-TikTok-use' },
}
