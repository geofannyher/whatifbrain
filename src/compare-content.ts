import type { Finding, Focus } from './content'

/** Heading over one brain. `without` puts the screens or the book away, for a half about life without them. `count` rewrites the title while the flood plays. */
export type Caption = { title: string; lines: string[]; without?: boolean; count?: (share: number) => string }
export type Side = { big?: string; text: string; source?: string }
/** One part of the page. `meaning` says in everyday words what is being tested. The brains show the 100 answers or the areas in `foci` while it is read. */
export type Topic = {
  id: string
  name: string
  meaning: string[]
  /** The visitor guesses `answer` before the brains and the text show it. */
  guess?: { question: string; hint: string; answer: number; other: string; why: string[] }
  puzzle?: { question: string; options: string[]; answer: number; explain: string }
  scroll: Side
  reading: Side
  limit: string
  limitSource?: string
  captions: [Caption, Caption]
  foci?: Focus[]
}

const pair = (x: number, y: number, z: number, radius: number): Focus[] => [-x, x].map((side) => ({ step: 0, at: [side, y, z], radius }))
/** Planning in front and steering attention on top: lateral prefrontal and parietal. */
const attention = [...pair(44, 36, 24, 20), ...pair(38, -56, 46, 17)]

export const flood = {
  name: 'Otakmu kebanjiran',
  story: [
    { text: 'Terus kenapa kalau sebanyak itu? Karena pikiranmu cuma bisa memegang sekitar 4 hal sekaligus. Yang satu belum sempat nempel, berikutnya sudah datang. Sisanya tumpah.', source: 'cowan' },
    { text: 'Itu baru dari scroll. Kalau semua media digabung, peneliti pernah memperkirakan sekitar 74 GB sehari, seperti menonton 15 film HD.', source: 'short' },
  ] as Finding[],
  limit: 'GB itu ukuran file yang lewat di depan mata, bukan yang tersimpan di otak. Jumlah gambar yang beterbangan hanya ilustrasi. 74 GB itu perkiraan untuk orang Amerika tahun 2015, dan satu film dihitung 5 GB.',
}

export const topics: Topic[] = [
  {
    id: 'ingat', name: 'Kenapa habis scroll rasanya kosong?',
    meaning: [
      'Ini pernah diuji. 57 mahasiswa dibagi jadi dua kelompok. Topiknya sama, sama-sama 10 menit. Satu kelompok dapat potongan-potongan pendek, satu lagi dapat satu video utuh. Lalu mereka ditanya apa yang diingat.',
    ],
    guess: {
      question: 'Tebak dulu: dari 100 jawaban, berapa yang benar di grup video pendek?',
      hint: 'Geser. Titik di otak kiri menyala sesuai tebakanmu.',
      answer: 43, other: 'Grup video utuh benar 66.',
      why: ['Kenapa bisa beda? Dugaan penelitinya, tiap ganti video ceritanya terputus, jadi ingatannya susah menyambung.', 'Di hasil scan, hubungan antara dua bagian dalam otak kelompok video pendek saat mengingat juga lebih lemah.'],
    },
    captions: [{ title: '43%', lines: ['jawaban benar', 'Grup video pendek'] }, { title: '66%', lines: ['jawaban benar', 'Grup video utuh'] }],
    scroll: { big: '43%', text: 'jawaban benar setelah video terpotong-potong', source: 'wei' },
    reading: { big: '66%', text: 'jawaban benar setelah satu video utuh', source: 'wei' },
    limit: 'Satu otak mewakili sekitar 5 orang, dengan nilai rata-rata kelompoknya. Titik terang adalah jawaban benar, yang redup salah. Garis menggambarkan satu cerita yang nyambung, bukan kabel otak asli. Buku belum diuji dengan cara ini. Di studi lanjutannya, yang belajar lewat video pendek juga lebih cepat lupa.', limitSource: 'weilearn',
  },
  {
    id: 'jebakan', name: 'Gampang terjebak jawaban cepat',
    meaning: ['Ada soal yang jawabannya kelihatan jelas, padahal salah. Yang diuji bukan pintar atau tidak, tapi sempat berhenti dan mikir dulu atau tidak. Kemampuan yang sama kamu butuhkan saat ketemu judul heboh atau diskon "tinggal 5 menit".'],
    puzzle: {
      question: 'Coba satu. Teratai di danau menggandakan luasnya tiap hari. Hari ke-48 danau penuh. Hari ke berapa danau terisi setengah?',
      options: ['Hari ke-24', 'Hari ke-47'], answer: 1,
      explain: 'Kalau besok dobel jadi penuh, berarti hari ini setengah. Angka 24 muncul lebih dulu di kepala, dan butuh jeda untuk menolaknya.',
    },
    captions: [{ title: '2,41 dari 3', lines: ['soal jebakan benar', 'Habis 30 menit TikTok'] }, { title: '2,70 dari 3', lines: ['soal jebakan benar', 'Habis 30 menit e-book'] }],
    scroll: { big: '2,41', text: 'dari 3 soal benar, setelah 30 menit TikTok' },
    reading: { big: '2,70', text: 'dari 3 soal benar, setelah 30 menit membaca e-book' },
    limit: 'Baru 30 menit saja sudah ada selisih. Selisihnya kecil, dan diukur saat itu juga.', limitSource: 'jiang',
    foci: attention,
  },
  {
    id: 'fokus', name: 'Susah bertahan di satu hal',
    meaning: ['Baru baca satu halaman, tangan sudah mencari HP. Fokus itu kemampuan bertahan di satu hal tanpa pindah-pindah.'],
    captions: [{ title: 'Lebih sering', lines: ['sulit fokus', 'Sering video pendek'] }, { title: 'Lebih jarang', lines: ['sulit fokus', 'Suka baca sejak kecil'] }],
    scroll: { text: 'Makin banyak menonton video pendek, cenderung makin sulit fokus dan menahan diri.', source: 'nguyen' },
    reading: { text: 'Anak yang dari kecil suka membaca cenderung lebih sedikit punya gejala sulit fokus.', source: 'sun' },
    limit: 'Dua-duanya hubungan, belum tentu penyebab.',
    foci: attention,
  },
  {
    id: 'niat', name: 'Lupa tadi mau ngapain',
    meaning: ['Buka HP niatnya balas chat, lalu mampir scroll sebentar. Begitu ditutup, chat-nya belum dibalas.'],
    captions: [{ title: 'Lebih sering gagal', lines: ['menjalankan niatnya', 'Habis jeda TikTok'] }, { title: 'Belum diuji', lines: ['pada pembaca buku'] }],
    scroll: { text: 'Setelah jeda main TikTok, orang lebih sering gagal menjalankan niat awalnya.', source: 'chiossi' },
    reading: { text: 'Yang rajin baca buku saja belum ada penelitiannya di sini, apalagi yang tidak baca dan cuma scroll. Yang sudah ketahuan: habis scroll, niat gampang hilang.' },
    limit: 'Studi kecil, 60 orang, diukur saat itu juga. Jeda tanpa HP tidak memberi efek yang sama.', limitSource: 'chiossi',
    foci: pair(26, 58, 6, 20),
  },
  {
    id: 'uang', name: 'Maunya sekarang, bukan nanti',
    meaning: ['Pilih mana: 50 ribu sekarang, atau 100 ribu bulan depan? Menabung, belajar, dan olahraga semuanya butuh kemampuan menunggu.'],
    captions: [{ title: 'Pilih sekarang', lines: ['walau hadiahnya kecil', 'Makin lekat dengan HP'] }, { title: 'Belum diuji', lines: ['pada pembaca buku'] }],
    scroll: { text: 'Makin lekat dengan HP, makin condong memilih hadiah kecil sekarang daripada hadiah besar nanti.', source: 'wilmer' },
    reading: { text: 'Belum kami temukan penelitiannya pada pembaca buku.' },
    limit: 'Yang diukur pemakaian HP secara umum. Ini hubungan, belum tentu penyebab.',
    foci: [...pair(10, 12, -8, 10), ...pair(44, 36, 24, 18), { step: 0, at: [0, 46, -8], radius: 16 }],
  },
  {
    id: 'paham', name: 'Merasa belajar, tapi kurang paham',
    meaning: ['Video "belajar dalam 60 detik" terasa padat. Tapi waktu dites, hasilnya beda.'],
    captions: [{ title: 'Lebih rendah', lines: ['nilai kuisnya', 'Belajar dari video pendek'] }, { title: 'Lebih tinggi', lines: ['nilai kuisnya', 'Belajar dari teks'] }],
    scroll: { text: 'Belajar lewat video pendek: nilai kuis lebih rendah.', source: 'otto' },
    reading: { text: 'Belajar lewat teks: nilai kuis lebih tinggi.', source: 'otto' },
    limit: 'Satu eksperimen, 123 orang.',
    foci: [{ step: 0, at: [-52, 18, 16], radius: 18 }, { step: 0, at: [-58, -42, 12], radius: 17 }, ...pair(26, -20, -14, 11)],
  },
]

/** What is known about the length of time the visitor filled in. */
export type Band = { upTo: number; name: string; scroll: Side[]; reading: Side; limit: string; captions: [Caption, Caption] }

export const bands: Band[] = [
  {
    upTo: 2, name: 'hitungan hari',
    scroll: [{ text: 'Sekali duduk 30 menit saja, skor soal jebakan sudah lebih rendah.', source: 'jiang' }, { text: 'Kalau isinya berita buruk, 2 sampai 4 menit sudah menurunkan suasana hati.', source: 'buchanan' }],
    reading: { text: 'Kelompok yang membaca e-book 30 menit skornya lebih tinggi.', source: 'jiang' },
    limit: 'Ini efek sesaat.',
    captions: [{ title: 'Menurun', lines: ['skor soal jebakan', 'Baru 30 menit'] }, topics[1].captions[1]],
  },
  {
    upTo: 45, name: 'hitungan minggu',
    scroll: [{ text: 'Mahasiswa yang lebih sering menikmati musik lewat video pendek makin lemah mengendalikan perhatiannya 6 minggu kemudian.', source: 'dong' }],
    reading: { text: 'Membaca satu novel selama 9 malam menguatkan hubungan antarbagian otak di area bahasa.', source: 'berns' },
    limit: 'Studi scroll memakai pengakuan peserta. Di studi novel, efeknya cepat memudar setelah bukunya tamat.',
    captions: [{ title: 'Menurun', lines: ['kendali perhatian', '6 minggu kemudian'] }, { title: 'Menguat', lines: ['hubungan area bahasa', '9 malam baca novel'] }],
  },
  {
    upTo: 364, name: 'hitungan bulan',
    scroll: [{ text: 'Pelajar yang makin sulit lepas dari video pendek makin turun semangat dan keterlibatannya di sekolah beberapa bulan kemudian.', source: 'li' }],
    reading: { text: 'Latihan membaca intensif memperbaiki "kabel" penghubung di otak anak yang kesulitan membaca.', source: 'keller' },
    limit: 'Arahnya bolak-balik: yang malas sekolah juga jadi lebih banyak scroll. Studi membaca dilakukan pada anak 8 sampai 10 tahun.',
    captions: [{ title: 'Menurun', lines: ['semangat sekolahnya', 'Sulit lepas dari video pendek'] }, { title: 'Membaik', lines: ['"kabel" otaknya', '100 jam latihan baca'] }],
  },
  {
    upTo: Infinity, name: 'hitungan tahun',
    scroll: [
      { text: '8.324 anak diikuti selama 4 tahun. Makin banyak waktunya di medsos, makin naik gejala sulit memperhatikan, sedikit demi sedikit tiap tahun.', source: 'nivins' },
      { text: 'Remaja yang makin sulit lepas dari medsos punya skor ingatan dan kosakata yang lebih rendah.', source: 'nagata' },
    ],
    reading: { text: 'Lansia yang membaca minimal seminggu sekali lebih kecil kemungkinannya mengalami penurunan daya pikir selama 14 tahun.', source: 'chang' },
    limit: 'Medsos secara umum, pada anak dan remaja. Efek per orangnya kecil, dan ini hubungan, bukan bukti pasti sebab-akibat.',
    captions: [{ title: 'Menurun', lines: ['perhatian dan ingatan', 'Makin lama di medsos'] }, { title: 'Lebih terjaga', lines: ['daya pikir di usia tua', 'Baca tiap minggu'] }],
  },
]

export const limits = {
  name: 'Kabar baiknya: bisa dibatasi mulai hari ini',
  question: 'Mau kamu batasi jadi berapa sehari?',
  /** Hours per day. Half an hour is what Hunt 2018 tested for social media, two hours what Pieh 2025 tested for the whole phone. */
  choices: [0.5, 1, 2],
  how: 'Pasang sekarang, mumpung ingat. iPhone: Pengaturan, Durasi Layar, lalu batas aplikasi. Android: buka Setelan, lalu cari "Kesehatan Digital". Nama menunya bisa sedikit beda di tiap HP.',
  findings: [
    { text: 'Mahasiswa yang membatasi HP maksimal 2 jam sehari selama 3 minggu merasa lebih tenang, tidur lebih baik, dan gejala depresinya berkurang. Begitu batasnya dilepas, waktu layarnya cepat naik lagi.', source: 'pieh' },
    { text: 'Yang membatasi medsos jadi sekitar 30 menit sehari merasa tidak sekesepian sebelumnya.', source: 'hunt' },
    { text: 'Internet HP diblokir 2 minggu, kemampuan menjaga fokus ikut membaik.', source: 'castelo' },
  ] as Finding[],
  captions: [{ title: 'Membaik', lines: ['stres dan tidurnya', 'HP maksimal 2 jam sehari'], without: true }, { title: 'Pembaca buku', lines: ['Waktumu bisa', 'pindah ke sini'] }] as [Caption, Caption],
  film: 'Dokumenter CNA Insider mengajak lima remaja memakai HP jadul selama 10 hari. Skor tes membaca dan fokusnya secara umum naik. Ini cerita, bukan penelitian: pesertanya cuma lima dan tanpa pembanding.',
  links: [
    { label: 'Tonton hasil tesnya (menit 30:40)', url: 'https://www.youtube.com/watch?v=y4AvlAUYWEM&t=1840s' },
    { label: 'Bagian 1', url: 'https://www.youtube.com/watch?v=pE8rQ5-2LEw' },
  ],
}
