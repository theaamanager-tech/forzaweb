# Lanjutkan Silvershard · Taman Langit

**Checkpoint 0.3.1 · 24 Desember 2026 · `game/silvershard-taman-langit`.** Gunakan HEAD cabang ini, lanjutan `43ddb0a`, bukan `main` atau arsip Jejak Fajar di bawah. [README.md](README.md) adalah panduan bermain terkini.

### Perubahan sejak `43ddb0a`

- Pose Arka bertahan selama jeda benturan. Transisi berbalik, mengerem dan mendarat lebih halus. Balas Fajar bergerak ke depan pada sumbu kedalaman, jejak Orison lebih singkat dan dibersihkan saat mengulang.
- Kamera mengantisipasi masuknya Kumbang Bara serta ujung rangkaian letusan. Di Titian Awan, kamera mengikuti laju Arka; cincin memperkirakan pendaratan berdasarkan posisi, kecepatan dan gravitasi. Penanda ini tidak mengubah fisika.
- Peringatan emas menandai waktu untuk menghindar. Panah dan cincin membedakan letusan yang segera meledak. Angka kerusakan disusun terpisah dari peringatan dan kombo. Hasil dan rekor per mode menampilkan perseratus detik.
- `?webgl` dipertahankan saat masuk Jejak Fajar dari menu dan saat kembali dari viewer. HTML mandiri tidak memuat kedua tautan tersebut. Profil klasik tetap terpisah.

### Menyiapkan checkout

```sh
git clone --single-branch --branch game/silvershard-taman-langit https://github.com/theaamanager-tech/forzaweb.git
cd forzaweb
npm ci
npm run build
npm test
npm run portable
node source/serve.mjs 4187
```

Gunakan Node.js 22.18+. Buka `http://127.0.0.1:4187/`. Untuk bermain dari checkout atau ZIP sudah cukup menjalankan server: `source/play/game.js` disertakan. Setelah mengedit sumber, bangun ulang bundle dan HTML mandiri. Jangan mengedit bundle secara langsung.

### Uji Chrome

Pasang Google Chrome dan Playwright Python (`python -m pip install playwright` di lingkungan virtual). Dari terminal kedua di akar proyek, jalankan perintah berikut. Hapus `--trial` untuk menguji Petualangan. Jalankan satu per satu karena kedua jalur grafis menggunakan CPU saat memakai SwiftShader.

```sh
python scripts/playtest.py --software --paced --trial --renderer both --output ../qa
python scripts/playtest.py --software --paced --trial --renderer both --touch --output ../qa
python scripts/playtest.py --software --paced --trial --renderer both --portrait --output ../qa
python scripts/playtest.py --software --paced --trial --renderer both --offline dist/taman-langit.html --output ../qa
```

- `?uji` mengekspos pengamatan sesi dan peristiwa. Tombol keyboard atau sentuh dikirim melalui browser. `--paced` memajukan jam Chrome 60 ms per langkah agar renderer lambat tidak melewati jendela input. Simulasi tetap 120 Hz; ini bukan pengukuran FPS.
- Ujian Senja harus menang atas tiga penjaga, memakai Tukik Ombak, membalas serudukan dan terkaman serta melewati lima letusan Amukan Surya. Skrip juga keluar dari tayangan lebih awal, lalu memutar ulang sampai akhir dan membandingkan keadaan serta peristiwa dengan sesi asli.
- `--offline` mematikan jaringan **sebelum** navigasi `file://`, memeriksa lisensi dan menolak upaya HTTP(S) atau WebSocket. Tidak perlu server untuk perintah ini. Gambar dan `run.json` masuk ke direktori terpisah per kombinasi.
- Klasik: uji `/?webgl` → **Jejak Fajar**, lalu ulangi dari `/` tanpa parameter. Periksa duel, kota, misi, inventaris, keberangkatan dan profil setelah kembali. Di viewer coba `/inspect.html?clip=Solstice&webgl` dan `/inspect.html?clip=Solstice`. Ubah klip, tampilkan tulang dan wireframe, jeda, putar lalu kembali ke arena. Untuk model lain tambahkan `&asset=arka-fajar`, `arka`, `mistfang`, `cinderhorn` atau `beast`.

### Peta sumber

- `source/index.html` dan `source/langit/main.ts` menghubungkan input, audio, HUD dan dialog. `session.ts` merekam input per tick; `dungeon.ts` dan `moves.ts` memuat aturan tempur. `view.ts`, `motion.ts`, `trails.ts` dan `source/src/effects.js` mengatur kamera, pose dan efek. Berkas efek juga dipakai Jejak Fajar.
- `source/assets/arka-langit.glb`: 80 tulang, 42 klip termasuk `AirSlash2`, `AirSlash3`, `Bloom`, `Solstice`, `Starfall`. Master di `source/art/garden/Arka.blend`. Ekspor ulang **hanya bila perlu, di salinan kerja**, dengan Blender 5.3: `blender -b --factory-startup --python-exit-code 2 --python source/art/fajar/build.py -- --langit`.
- Buat ZIP dari commit yang sudah diuji: `git archive --format=zip --prefix=silvershard/ -o ../silvershard.zip HEAD`. Master Blender, GLB, aset, lisensi dan bundle harus ikut. `dist/`, video dan log QA dibagikan terpisah, bukan bagian dari ZIP sumber.

---

## Arsip Jejak Fajar 0.2.0 dan rencana awal 0.3.0 (bukan status terkini)

**Titik lanjut: 0.2.0, 24 Desember 2026 WIB.** Gunakan `silvershard.zip` yang disertakan dengan panduan ini. Ini game 3D satu pemain yang sudah bisa dimainkan, bukan kumpulan bahan mentah. Tidak perlu merakit ulang versi 0.1.0, mengunduh checkpoint lama, atau memulai proyek baru.

## Mulai di workspace baru

1. Ambil **silvershard.zip** dan **lanjutkan.md** dari folder Silvershard di Drive pribadi atau dari lampiran. Jika workspace lain tidak bisa membuka tautan pribadi, unduh ZIP dari workspace asal dan unggah sebagai berkas ke workspace tujuan. Panduan juga ada di dalam ZIP.
2. Ekstrak ke direktori kosong. Jangan ekstrak di atas pekerjaan yang sudah ada. Masuk ke satu folder `silvershard/` yang berisi `source/`, `collaborators/`, `test/`, `package.json`, `README.md`, dan `LANJUTKAN.md`. Pastikan versi pada `package.json` adalah **0.2.0**.
3. Pakai Node.js 18+ dan Chrome atau Edge dengan akselerasi grafis. Tidak perlu akun, Blender, akses internet untuk aset, atau `npm install`. Jalankan dari **akar game**, bukan dari subfolder `server/`:

```sh
npm test
node source/serve.mjs 4187
```

4. Buka **http://127.0.0.1:4187/** di komputer yang menjalankan server. Di Windows bisa juga klik dua kali **mainkan.cmd** sebagai pengganti perintah server. Bila port sibuk, pakai alamat yang dicetak launcher atau ganti angka port di perintah dan URL. Jangan klik langsung HTML dari dalam ZIP. Hentikan server terminal dengan `Ctrl+C`.
5. Di mesin jarak jauh, gunakan pratinjau port dari lingkungan itu. URL lokal komputer lama tidak berpindah. `/?webgl` memaksa WebGL 2; halaman utama mencoba WebGPU terlebih dahulu.

**Pesan siap tempel:**

> Lanjutkan Silvershard 0.2.0 dari ZIP terlampir, jangan mulai dari nol. Ekstrak terpisah, baca LANJUTKAN.md dan README.md, jalankan npm test lalu cek Petualangan serta Duel klasik. Pertahankan model, master Blender, lisensi, tes, profil karakter dan kedua jalur render 3D. Jika belum ada arahan lain, lanjutkan Nara dari collaborators/keeper sesuai prioritas di bawah. Setelah diuji, perbarui ZIP dan panduan.

## Berkas game dan karakter berbeda

ZIP berisi kode, model, tekstur, master, skrip dan tes. **Tidak ada data pribadi atau karakter pemain di dalam ZIP.** Saat hendak berpindah browser, port, komputer, atau workspace:

- Di game lama, dari menu utama atau kota buka **Pengaturan → Ekspor karakter**. Simpan `silvershard-arka.json` sendiri, terpisah dari paket kode. Jangan masukkan profil pribadi ke distribusi.
- Di game baru, pilih **Pengaturan → Impor karakter**, pilih JSON, cocokkan level, XP dan koin, lalu pilih **Ganti karakter**. Ini menimpa, bukan menggabungkan karakter. Ekspor karakter di tujuan lebih dahulu bila perlu. Memilih **Batal** atau berkas rusak tidak mengubah profil.
- Penyimpanan otomatis memakai `localStorage` per alamat, port, dan profil browser: `silvershard.profile.v1` untuk karakter, `silvershard.options` untuk preferensi. Karakter mencakup XP, koin, inventaris, perlengkapan, misi, jalur, peringkat latihan dan rekor. Pertarungan aktif, pengaturan perangkat dan pilihan kesulitan tidak ikut ekspor.
- Saat data tidak terbaca atau penyimpanan ditolak, tab masih bisa dimainkan. Perhatikan peringatan di kota, ekspor sebelum menutupnya. Data tidak terbaca tidak ditimpa otomatis.

## Yang sudah terintegrasi dan cara memeriksanya

- **Petualangan → Lazuardi.** Profil baru: Lv. 1, 2.450 HP, 140 koin. Tekan **Terima** pada Segel Nara sebelum berangkat. Ada Inventaris (`I`), Tempa, tiga jalur dengan tiga peringkat masing-masing, dan level 1–10. Hanya perlengkapan terpasang dan jalur aktif yang memberi bonus. Kota masih berupa layar persiapan dengan panggung dan Arka 3D, bukan dunia bebas.
- **Normal → Masuk Dungeon.** Dengan profil baru tanpa mengganti barang atau berlatih, tekan `3` saat mulai: HP Serigala Embun di Telaga Embun menjadi **3.770 / 10.900**. Lanjut ke Kumbang Bara di Kawah Bara (14.800 HP), lalu Sunwarden di Menara Fajar (20.200 HP). Pergantian ruang memulihkan 30% HP maksimum dan 40 MP hingga batasnya. Tumbang sekali mengakhiri ekspedisi tanpa rampasan. Lepas input saat KO lalu tekan lagi di ruang baru.
- **Kontrol.** `A/D` bergerak, `C` sambil bergerak untuk berjalan, `Spasi` lompat dua kali, `Shift` hindar, `E` melesat. Coba `1` menembus lawan, `2` melontarkan, tahan `Z` untuk sambungan udara. `X` menebas dan mengirim gelombang, `3` Gerhana Fajar. Perhatikan peringatan merah, jangan hanya menahan `Z`. `H` panduan, `Esc/P` jeda, `F3` statistik, `M` suara, `F` layar penuh. Rincian di README.md.
- **Hadiah.** Setelah 3/3 ruang, kembali ke kota dan klaim Segel Nara sekali (+75 XP, +100 koin, jimat). Hadiah per tingkat: Cakar Senja, Zirah Senja atau Bintang Jatuh. Duplikat menjadi Inti Pijar. Waktu penilaian berasal dari simulasi aktif, bukan durasi video atau waktu jeda. Muat ulang, buka kembali kota dan cocokkan level serta inventaris.
- **Duel klasik.** Dari menu, **Mulai Duel** atau `Enter`. Arka 2.450 HP / 120 MP vs Sunwarden 18.600 HP di Gerbang Fajar. Tekan `3` sekali dari posisi awal tanpa serangan lain: sisa HP lawan **11.470**. Menang dua ronde untuk menutup duel. Jalur ini tidak memakai atau memberi progres Petualangan.

## Hasil pemeriksaan 0.2.0

- **20/20 tes Node**: 11 tes duel asli, 7 tes petualangan/aset, 2 tes pemindahan dan pemulihan profil. Sintaks modul JS, server lokal dan skrip Python diperiksa.
- Chrome Windows menjalankan kedua jalur grafis dengan input keyboard. Duel klasik 2–0, kelima tombol jurus, main ulang, jeda dan menu. Dungeon Normal 3/3, hasil A, misi, latihan, tempa dan pemasangan Cakar Senja berhasil. Sesudah muat ulang: Lv. 2, 195 koin setelah transaksi, 2.480 HP, serangan 115%; duel klasik tetap memakai statistik awal. Kekalahan di Tantangan tidak memberi hadiah.
- Ekspor dari profil browser WebGPU dan impor ke sesi browser bersih WebGL 2, tolak berkas rusak, batal, konfirmasi ganti, dan muat ulang berhasil. Jeda menampilkan **Jeda**, lalu **Mengukur…** dan angka FPS baru setelah lanjut.
- Emulasi sentuh Chrome 844×390 dan 390×844: tombol menu, misi, Inventaris, bergerak sambil menyerang, bantuan, jeda, dan ultimate klasik. **Belum diuji pada ponsel fisik.**

### Pengukuran permainan, bukan viewer

Windows, AMD Radeon RX 6600 XT, driver 32.0.21045.35002, Chrome 159.0.8154.113 headless, buffer **1920 × 1080**, skala perangkat 1. Interval antar-frame dari akhir render Babylon, sejak pertarungan dimulai sampai sebelum dialog hasil; pergantian arena ikut dihitung. Masing-masing baris satu sesi lengkap, waktu berjalan normal, tanpa tangkapan layar atau rekaman saat diukur.

| Mode | Jalur / preset | Durasi | FPS rata-rata | p95 / p99 (ms) | Terlama (ms) | >25 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Duel 2–0 | WebGPU Tinggi | 26,10 dtk | 59,88 | 18,0 / 19,2 | 64,1 | 1 |
| Duel 2–0 | WebGL 2 Tinggi | 26,10 dtk | 59,80 | 18,0 / 19,2 | 68,2 | 3 |
| Duel 2–0 | WebGPU Ultra | 26,07 dtk | 59,70 | 18,2 / 19,5 | 69,0 | 3 |
| Dungeon 3/3 | WebGPU Tinggi | 32,04 dtk | 59,82 | 17,7 / 19,2 | 59,3 | 4 |
| Dungeon 3/3 | WebGL 2 Tinggi | 32,01 dtk | 59,88 | 17,6 / 18,5 | 58,0 | 4 |

**Bukan jaminan 60 FPS stabil.** Masih ada lonjakan saat kombo pertama dan pergantian arena. Uji WebGL 2 sebelumnya pernah mencapai 210,5 ms. Untuk membandingkan revisi, ulangi beberapa kali per jalur pada mesin yang sama. Video terpisah berdurasi 46,53 detik, berasal dari tab game WebGPU 1280×720 dan Web Audio game; MP4 30 fps bukan tolok ukur render. Audio punya sinyal, belum dinilai lewat speaker.

## Peta source dan asal aset

| Lokasi relatif | Fungsi |
| --- | --- |
| `source/index.html`, `source/src/arena.css`, `journey.css` di direktori yang sama dengan arena.css | UI awal, HUD, kota, dialog, layar sentuh. |
| `source/src/main.js`, `controls.js`, `hud.js`, `audio.js`, `city.js` | Loop, menu, input, hasil, suara, stasiun kota dan pemindahan profil. |
| `source/src/duel.js` | Simulasi, kombo, AI, KO dan perpindahan ruang. Langkah simulasi maksimum 1/120 detik. |
| `source/src/game/journey.js` | Rute, HP, kesulitan, validasi dan simpan profil, pencegah klaim ganda. |
| `source/game/progress.ts` dan `source/src/game/progress.js` | Sumber TypeScript dan JS yang dibaca game untuk level, perlengkapan, resep, jalur, misi dan hadiah. Jaga kedua berkas tetap sinkron. |
| `source/src/arena.js`, `actor.js`, `visual.js`, `effects.js` | Kamera, switching aktor, pose tulang, shader WebGPU/WebGL 2, efek dan bayangan kontak. |
| `source/src/forest-stage/` | Hutan lama, stage dan workshop dari checkpoint, atlas skies.webp dan implementasi chapters.js untuk kota serta tiga arena. |
| `source/serve.mjs`, `source/vendor/`, `test/` | Server statis lokal, Babylon.js, loader, font, lisensi dan tes. |

Versi ini berangkat dari game 0.1.0 yang bisa dimainkan dan skrip checkpoint terakhir. Folder `source/art/` dan `collaborators/` adalah sumber produksi, bukan cache. Jangan hapus model lama, tekstur, skrip, lisensi, atau tes. Ekspor tidak dibutuhkan untuk bermain. Arka Fajar dan Mistfang diekspor ulang secara lokal dari skrip checkpoint, bukan salinan GLB byte demi byte. Kumbang Bara mendapat rig dan animasi dari sketsa yang ada.

| Model | Master/sumber | GLB di source/assets | Tulang / klip |
| --- | --- | --- | ---: |
| Arka Fajar aktif | `source/art/fajar/` + geometri dan tekstur induk | arka-fajar.glb | 77 / 37 |
| Arka awal | `source/art/` | arka.glb | 70 / 24 |
| Serigala Embun | `collaborators/veil-kin/` | mistfang.glb | 30 / 7 |
| Kumbang Bara | `collaborators/sun-forge/` | cinderhorn.glb | 31 / 7 |
| Sunwarden | `collaborators/sparring-beast/` | beast.glb | 29 / 7 |

Viewer: `/inspect.html` untuk Arka Fajar, tambahkan `?asset=arka`, `?asset=mistfang`, `?asset=cinderhorn` atau `?asset=beast`. Tambahkan `&webgl` jika sudah ada parameter. Untuk ekspor ulang **pada salinan kerja**, jalankan Blender 5.3 dengan contoh berikut dari akar game. Perintah menulis ulang master dan GLB. PNG sudah disertakan; bila ingin membentuk ulang palet, jalankan `python collaborators/veil-kin/loom.py` dan `python collaborators/sun-forge/enamel.py` memakai Python dengan Pillow dan NumPy sebelum Blender.

```sh
blender -b --factory-startup --python-exit-code 2 --python source/art/fajar/build.py
blender -b --factory-startup --python-exit-code 2 --python collaborators/veil-kin/mistfang.py
blender -b --factory-startup --python-exit-code 2 --python collaborators/sun-forge/animate.py
```

## Prioritas berikutnya

1. **Nara di Lazuardi.** Baru ada `collaborators/keeper/paint.py` dan `nara.png`. Bentuk master 3D, rig dan animasi diam/bicara, cek viewer, lalu kaitkan interaksi dengan misi yang sudah ada. Pertahankan status misi 0 belum diterima, 1 aktif, 2 bisa diklaim, 3 selesai. Jangan membuat sistem hadiah kedua.
2. **Performa dan rasa bermain.** Profilkan lonjakan kombo dan saat `setZone` membangun panggung. Uji keseimbangan Sulit/Tantangan, kamera di layar kecil, sentuhan perangkat fisik dan volume. Pertahankan reset cache material outline WebGL, satu pipeline postprocess, serta pasangan `beginFrame()/endFrame()` untuk frame awal WebGPU. Jangan mengganti render 3D dengan gambar 2D.
3. **Pekerjaan belum tersedia.** Sayap Lazu belum memiliki aset siap pakai. Login/party/server daring belum berjalan; `server/package.json` dan lock hanya metadata dari checkpoint tanpa implementasi. Jangan menjalankan skrip server daring atau menganggapnya dependensi game. Buat fitur daring sebagai tahap terpisah.
4. Sebelum serah terima berikutnya, jalankan tes, uji kedua mode dan profil sekali lagi dari ekstraksi bersih. Perbarui versi, panduan dan ZIP satu folder `silvershard/`; sisihkan berkas karakter, rekaman dan hasil QA dari arsip kode.

## Status kerja 0.3.0 — 24 Desember 2026 (belum selesai)

Cabang `game/silvershard-taman-langit` menyimpan pekerjaan lanjutan. `source/index.html` masih
memuat arena klasik 0.2.0 yang utuh; jalur baru belum dijadikan laman utama dan belum lolos
quality gate.

Sudah ada tetapi masih prototipe:
- `source/src/forest-stage/garden.js`: taman langit 3D di atas `createStage`/`effects.js`; telah
  dirender dalam Chrome WebGL2/WebGPU (software) namun belum dipoles menyeluruh.
- `source/langit/{route,moves,dungeon,trails,view}.ts`: aturan duel dua lawan, turun/pulih,
  sambungan serangan, kamera, partikel, jejak pedang, serta entrypoint tampilan. Belum ada `main.ts`
  (HUD, input, menu, hasil, dan audio belum dirangkai). `npm run build` untuk sementara hanya
  menjalankan typecheck.
- `source/langit/sound.ts` adalah salinan draf audio parsial; masih mengimpor `./sound/effects.js`
  yang belum tersedia, dan dikecualikan dari `tsconfig.json`.
- `source/art/garden/paint.py` menghasilkan tekstur bunga/shadows orisinal. Model Arka baru
  (`arka-langit.glb`) belum tersedia: subagen Blender berhenti sebelum menghasilkan file. Tampilan
  baru memakai `arka-fajar.glb` lama sampai model baru selesai.

Berikutnya, dengan akses alat yang normal:
1. Selesaikan rig/model `arka-langit` dan klip tambahan `Bloom`, `Solstice`, `Starfall`,
   `AirSlash2`, `AirSlash3`, atau petakan dulu klip lama sebagai fallback agar seluruh prototipe
   bisa dijalankan.
2. Buat `source/langit/main.ts` + HUD/CSS; hubungkan input keyboard/sentuh, level suara, pause,
   restart, layar hasil; bangun dengan `npm run build`.
3. Kembalikan `source/index.html` sebagai entrypoint baru HANYA setelah playthrough lengkap
   (gerak, uji panggung, semua skill, boss menang/kalah, WebGL2 dan WebGPU) lulus.
4. Beta tanpa GPU fisik: Chrome cloud memakai SwiftShader/llvmpipe. Untuk uji WebGPU headless
   perlu `--enable-unsafe-webgpu --use-gl=angle --use-angle=swiftshader --use-vulkan=swiftshader
   --enable-features=Vulkan`; tangkapan layar berhasil saat headed. Jangan mengklaim FPS GPU fisik.
5. Sebelum rilis, perbarui README, rakit ZIP sumber, dan sajikan lewat preview IPv4.
