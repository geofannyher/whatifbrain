<p align="center"><img src="public/logo.svg" width="96" height="96" alt="Logo whatifbrain, otak dari samping" /></p>

<h1 align="center">whatifbrain</h1>

Visualisasi 3D tentang apa yang terjadi di otak saat membaca buku dan saat doomscroll. Isi berapa jam kamu scroll tiap hari, tebak dampaknya, lalu lihat jawabannya, berdasarkan penelitian. Dibuat untuk orang umum, dalam Bahasa Indonesia, terutama lewat HP.

*A 3D visualisation, in Indonesian, of what reading and doomscrolling do to the brain, based on published studies. Code comments are in English.*

![Mode Bandingkan: otak yang kebanjiran potongan video di kiri, otak pembaca buku yang rapi di kanan](docs/bandingkan.jpg)

![Menebak hasil ujian ingatan, melihat jawabannya, lalu memilih batas harian di layar HP](docs/hp.jpg)

## Isinya

| Mode | Yang dilihat pengunjung |
| --- | --- |
| **Bandingkan** (halaman pertama) | Dua otak berdampingan. Tebak berapa hari yang habis, lalu gulir: banjir informasi per hari, enam dampak, penelitian untuk lama kebiasaan itu, dan pilih batas harianmu sendiri. |
| **Doomscroll** | Deretan layar HP yang terus digeser, dan jalur sistem hadiah. |
| **Membaca** | Buku di depan otak, dan jalur dari melihat huruf sampai memahami kalimat. |
| **Jelajah** | Otak 3D yang bisa diputar. Ketuk satu bagian untuk tahu tugasnya. |

Bandingkan memakai pola tebak, lihat, jelaskan (*Predict-Observe-Explain*, White & Gunstone 1992) di dua tempat. Menebak tidak pernah wajib. Alasannya ada di [DESIGN.md](DESIGN.md).

## Mulai

Butuh Node.js 20.19 ke atas, atau 22.12 ke atas.

```sh
npm install
npm run dev
```

Buka http://localhost:5199. Tidak ada server, database, atau kunci API. Semua hitungan berjalan di browser, dan isian pengunjung tidak dikirim ke mana pun.

| Perintah | Gunanya |
| --- | --- |
| `npm run dev` | Jalankan lokal di port 5199 |
| `npm run build` | Cek tipe, lalu buat hasil produksi di `dist/` |
| `npm run preview` | Lihat hasil produksi secara lokal |
| `npm run check -- hp` | Tes otomatis lewat Chrome (lihat [Tes](#tes)) |
| `npm run model` | Bangun ulang model otak. Tidak perlu untuk pemakaian biasa, karena `brain.glb` sudah ada di repo |

## Cara kerjanya

TypeScript, [three.js](https://threejs.org) untuk 3D, [GSAP](https://gsap.com) untuk transisi, dan [Vite](https://vite.dev). Tanpa framework UI.

```
index.html              Kerangka halaman dan layar loading
src/
  main.ts               Titik mulai: ganti mode, panel teks, tombol, status loading
  content.ts            Teks mode Jelajah, Membaca, Doomscroll, dan SEMUA sumber
  compare-content.ts    Teks mode Bandingkan
  compare.ts            Hitungan dan perilaku mode Bandingkan
  style.css
  scene/
    viewer.ts           Kamera, animasi, dan penggambaran. Semua yang 3D diatur dari sini
    pathways.ts         Jalur saraf yang menyala, dan konversi koordinat otak
    props.ts            Buku, layar HP, dan titik cahaya menuju mata
    flood.ts            Animasi banjir informasi
    memory.ts           100 titik ingatan per otak (43 lawan 66), digambar untuk 6 otak per kelompok
    art.ts              Gambar isi layar dan halaman buku, dibuat lewat kode
    shaders.ts          Semua shader GLSL
scripts/
  build-model.mjs       Membuat public/models/brain.glb
  check.mjs             Tes otomatis
public/                 Model otak, logo, dan ikon
DESIGN.md               Alasan di balik desain dan aturan kejujuran isi
```

Alurnya satu arah: `main.ts` membaca teks dari `content.ts`, menampilkannya di panel, lalu menyuruh `BrainViewer` di `viewer.ts` mengubah gambar. Kode 3D tidak pernah mengubah halaman langsung. Ia hanya memberi kabar lewat tiga callback: `onPick`, `onMarkers`, dan `onFlood`.

Di mode Bandingkan, adegan yang sama digambar dua kali per frame, sekali untuk tiap setengah layar. Bagian teks yang sedang dibaca menentukan apa yang ditampilkan kedua otak (`follow()` di `compare.ts`).


## Tes

Butuh Google Chrome dan `npm run dev` yang sedang berjalan di terminal lain.

```sh
npm run check -- hp
```

Pilihannya `hp`, `kecil`, `desktop`, dan `kurang-gerak` (pengunjung yang meminta gerakan dikurangi). Skrip ini mencoba semua kontrol dan menyimpan screenshot, lalu menulis lokasi foldernya. Kalau Chrome tidak ditemukan, isi `CHROME_PATH` dengan lokasinya. Sejauh ini baru dicoba di macOS.

## Menayangkan

Isi folder `dist/` bisa ditaruh di hosting statis mana pun. Untuk GitHub Pages yang alamatnya memakai nama repo, sebutkan nama itu saat build:

```sh
npm run build -- --base=/nama-repo/
```

Situs aslinya tayang di Vercel dan menghitung kunjungan dengan [Vercel Web Analytics](https://vercel.com/docs/analytics), hanya di hasil produksi. Kalau tidak memakai Vercel, hapus `inject()` di bagian bawah `src/main.ts`.

Pindah alamat? Ganti juga `https://whatifbrain.vercel.app/` di tag `og:` dalam `index.html`, supaya gambar preview muncul saat tautannya dibagikan. Gambarnya ada di `public/og.jpg`.

## Soal isi dan kejujuran data

- Tiap klaim membawa sumber dan batasannya. Daftar lengkapnya ada di tombol **Sumber** dan di `src/content.ts`.
- Kebanyakan penelitiannya menunjukkan hubungan, bukan sebab-akibat. Ini bukan nasihat medis.
- Visualnya ilustrasi. Tebal jalur adalah kurva karangan, karena belum ada studi yang memberi angka jam ke perubahan otak. Posisi area otak juga perkiraan.
- GB di animasi banjir adalah ukuran file yang lewat di depan mata, bukan yang tersimpan di otak.
- Angka 840 MB per jam dari WhistleOut baru dibaca lewat kutipan di hasil pencarian. Halaman aslinya masih perlu dicek.

Mau menambah klaim? Baca minimal abstrak aslinya, tulis batasannya, dan jangan mengubah hubungan jadi sebab-akibat. Aturan lengkapnya ada di [DESIGN.md](DESIGN.md).

## Lisensi

- **Kode:** [MIT](LICENSE). Bebas dipakai, diubah, dan disebarkan, asal teks lisensinya ikut dicantumkan. Tidak berlaku untuk model otak dan logo di bawah ini.
- **Model otak dan logo** (`public/models/brain.glb`, `public/logo.svg`, ikon di `public/`, dan gambar otak di `index.html`): turunan dari BodyParts3D yang disederhanakan dan diwarnai ulang, jadi ikut [CC BY-SA 2.1 Jepang](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en). Atribusi wajib: "BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan". File STL aslinya diambil dari [Kevin-Mattheus-Moerman/BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D).
- **Huruf:** Bricolage Grotesque dan Hanken Grotesk, SIL Open Font License.
- **Pustaka lain** memakai lisensinya masing-masing. GSAP memakai [lisensi standarnya sendiri](https://gsap.com/standard-license), bukan MIT.
