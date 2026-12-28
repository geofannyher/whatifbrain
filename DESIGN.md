# Arah desain

Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

- **Pembaca:** orang umum, Bahasa Indonesia, terutama lewat HP.
- **Suasana:** ruang baca yang tenang di siang hari, lalu gelap saat jalur saraf menyala. Bukan dashboard medis.
- **Pembeda:** versi pertama (krem, serif, otak warna daging) terlalu mirip Anatomy Atelier. Diganti hijau sage, huruf grotesk, dan otak porselen. Pembuluh darah karangan juga dibuang, karena tidak ada di data modelnya.
- **Warna:** sage dan hijau tua saat menjelajah. Aksen lain mengikuti sumber cahaya: membaca = lampu baca (amber), doomscroll = layar HP (biru pucat). Bukan hijau lawan merah, supaya tidak menghakimi.
- **Gelap:** hanya saat jalur saraf menyala, karena cahaya butuh latar gelap supaya terbaca.
- **Huruf:** Bricolage Grotesque untuk judul (tegas dan sedikit tidak rata, terasa buatan tangan), Hanken Grotesk untuk teks karena jelas di ukuran kecil.
- **Motif:** dua cahaya, lampu baca dan layar HP. Titik bernomor di model sama dengan nomor di daftar.
- **Benda di depan wajah:** buku yang halamannya terus dibalik dan deretan layar panjang yang terus digeser, supaya kebiasaannya langsung dikenali tanpa membaca. Layarnya melengkung mengikuti otak dan mengisi ruang di depannya, bukunya cuma satu. Keduanya menghadap wajah otak, bukan pengunjung, dan kamera berdiri di belakang samping kepala: otaknya yang menonton, pengunjung mengintip. Titik cahaya berjalan dari layar atau halaman, lewat mata, ke korteks visual di belakang. Otak digeser supaya ada tempat. Isi layar meloncat antar topik (kucing, berita, burger) karena loncatan itu yang dibahas.
- **Warna di layar HP:** satu-satunya tempat warna di luar palet boleh muncul, karena isinya meniru video.
- **Bandingkan:** satu otak membelah jadi dua supaya jelas titik awalnya sama. Input berbentuk kalimat, karena orang menjawab "berapa jam, berapa lama", bukan mengisi formulir.
- **Hasil dulu, jalur belakangan:** jalur saraf saja tidak menjawab "terus kenapa". Dua otak mengikuti bagian yang sedang dibaca dan judul di atasnya selalu menyebut hasil. Di bagian ingatan, tiap otak membelah jadi kelompok berisi 6, karena studinya membandingkan kelompok (28 dan 29 orang), bukan dua orang. 100 titik per otak mewakili 100 jawaban (43 lawan 66 benar), jadi bedanya terlihat tanpa membaca. Semua otak memakai rata-rata kelompoknya, karena nilai per orang tidak dikarang. Garisnya ilustrasi satu cerita yang nyambung. Otak kecil-kecil ini memakai model ringan (`crowd`) supaya tetap lancar di HP.
- **Banjir informasi:** potongan video dan tanda notifikasi terbang dari layar, menimbun otak, lalu tumpah. Di sisi buku, baris teks masuk satu per satu dan tersusun rapi. Angka di atasnya ikut naik sampai jumlah sehari. Bedanya berantakan lawan rapi, jadi terbaca tanpa tahu apa itu GB.
- **Halaman pertama:** Bandingkan, karena di situ ceritanya. Dulu Jelajah yang terbuka duluan, isinya cuma nama bagian otak.
- **Tebak, lihat, jelaskan, lakukan:** polanya dari Predict-Observe-Explain (White & Gunstone 1992). Orang yang cuma menonton gampang mengangguk, orang yang sudah menebak ingin tahu melesetnya. Cukup dua tebakan (jumlah hari dan jawaban benar di grup video pendek) supaya tidak terasa ujian. Tebakan ingatan langsung terlihat sebagai titik menyala di otak kiri. Satu tombol untuk semua: "Langsung lihat" kalau belum menebak, "Cek tebakanku" kalau sudah, jadi tidak ada yang tertahan. Slider mulai dari nol supaya angkanya tidak menggiring. "Lakukan" ada di akhir: pengunjung memilih batasnya sendiri dan langsung melihat hari yang kembali.
- **Tujuan:** orang sadar bahaya doomscroll lalu membatasi waktunya per hari. Bandingkan menampilkan dampak buruk yang ada penelitiannya dan ditutup dengan batas harian. Satu halaman tanpa tab, supaya cukup digulir.
- **Cerita dulu:** tiap bagian dibuka dengan kejadian sehari-hari, baru hasil penelitiannya. Tidak ada lipatan "Angka aslinya" di Bandingkan.
- **Bahasa:** kalimat utama harus dipahami tanpa statistik. Angka dan istilah masuk lipatan "Angka aslinya", kecuali di Doomscroll: di sana lipatannya dihapus karena terlalu teknis, cukup tautan sumbernya. Nama anatomi jadi keterangan kecil di bawah nama sehari-hari.
- **Layar loading:** otak 2D dari samping dengan garis tepi, dijiplak dari model yang sama dengan otak 3D, berputar patah-patah 8 langkah. CSS dan gambarnya ditulis langsung di `index.html` supaya tampil sebelum file lain datang.
- **Logo:** otak loading yang sama, lekukannya dikurangi supaya tetap terbaca di 16 px. Dipakai di tab browser dan di sebelah nama. Tidak ada persen di layar loading, cukup animasinya.
- **Gerak:** jalur tumbuh dan menipis hanya saat input berubah. Kilau di jalur bisa dijeda, dan mati saat pengguna memilih kurangi gerakan.

## Kejujuran

- Semua visual berlabel ilustrasi. Tebal jalur di Bandingkan adalah kurva karangan, dan halaman menyebutnya begitu. Belum ada studi yang memberi angka jam ke perubahan otak.
- Tiap klaim membawa jenis studi dan batasannya. Kalau studinya tidak ada, tulis "belum kami temukan".
- Angka 43% dan 66% berasal dari video terpotong lawan video utuh, bukan buku. Labelnya harus tetap menyebut video, dan otak kanan menghadap satu layar utuh, bukan buku.
- Jangan pakai tebakan di bagian yang risetnya cuma hubungan (fokus, uang). "Jawaban benar" di situ melebih-lebihkan buktinya.
- "Tiap ganti video ceritanya terputus" adalah dugaan peneliti Wei 2026, bukan hasil ukur. Halaman menyebutnya dugaan.
- 74 GB adalah ukuran file media (proyeksi UC San Diego untuk orang Amerika tahun 2015), bukan beban otak. Perbandingan 15 film HD memakai anggapan 5 GB per film dan ditulis di halaman.
- GB di animasi banjir adalah ukuran file yang lewat di depan mata, bukan yang tersimpan di otak, dan jumlah potongan yang terbang hanya ilustrasi. Halaman menulis keduanya. Scroll dihitung 840 MB per jam (uji WhistleOut, dibaca dari kutipan hasil pencarian, halamannya belum dibuka langsung). Buku dihitung dari jumlah kata, 7 huruf per kata.
- Buku dan layar disembunyikan saat bagian itu membahas hidup tanpanya (setelah berhenti, 2 minggu tanpa internet HP).
- Isi layar dan buku karangan sendiri, tanpa logo atau tampilan aplikasi asli.
- Dokumenter CNA diperlakukan sebagai cerita, bukan bukti. Nama peserta tidak ditulis karena mereka remaja.
