# Silvershard · Taman Langit

**0.3.1 · Game aksi pedang 3D untuk satu pemain.** Kendalikan Arka dengan pedang Orison, kalahkan Serigala Embun, seberangi pulau-pulau di atas awan, lalu hadapi Sunwarden di Takhta Surya. Pilih **Petualangan** untuk rute cerita, atau **Ujian Senja** untuk menghadapi Kumbang Bara dan Sunwarden yang lebih kuat. Setelah menang, **Tonton Ulang** memutar gerakan yang benar-benar terjadi; perekaman input berjalan pada simulasi tetap 120 Hz. Semua bisa dimainkan tanpa akun atau layanan daring.

![Pertarungan Arka di Taman Langit, direkam dari game di Chrome](previews/taman-langit.webp)

## Mulai bermain

**Punya `taman-langit.html` mandiri?** Buka langsung dengan Chrome. Model, tekstur, font, animasi dan audio Taman Langit sudah ada di dalamnya. Tidak perlu server. Mode klasik dan viewer model hanya ada di paket sumber.

**Punya ZIP sumber atau checkout Git?** Ekstrak seluruh ZIP, lalu buka folder yang berisi `package.json`, `source/` dan `mainkan.cmd`. Gunakan Node.js **22.18+** dan Chrome atau Edge dengan WebGPU atau WebGL 2. Untuk bermain, tidak perlu menginstal dependensi atau Blender.

- **Windows:** klik dua kali `mainkan.cmd`. Biarkan jendela server terbuka. Jika port 4187 sibuk, launcher mencoba port berikutnya.
- **Terminal:** dari akar proyek, jalankan `node source/serve.mjs 4187` atau `npm start`. Buka [http://127.0.0.1:4187/](http://127.0.0.1:4187/). Jika perlu, ganti `4187` di perintah `node` dan alamat. `Ctrl+C` menghentikan server.

Jangan klik langsung `source/index.html`: versi sumber memuat modul dan model melalui HTTP. Pilih **Mulai Dungeon** atau tekan `Enter`. Tekan `H` untuk melihat panduan di dalam game.

## Rute pertama

1. **Kebun Embun.** Arka mulai dengan 2.450 HP dan 120 MP. Dekati Serigala Embun (12.700 HP), tahan `Z`, lalu lepas setelah tebasan keempat. Saat dekat, tekan `2` dan segera tahan `Z` lagi untuk mengangkat lawan, menyambung di udara dan membantingnya. Jurus `3` bisa dipakai setelah mendarat.
2. **Titian Awan.** Lari ke kanan dan lompat menjelang tepi tiap pulau. Tekan lompat sekali lagi di udara untuk menambah jarak. Jika jatuh, angin mengangkat Arka dari pulau terakhir yang dipijak. Mendarat di arena terakhir memulihkan hingga 640 HP dan 48 MP.
3. **Takhta Surya.** Sunwarden (29.600 HP) bisa menerkam, mencakar dan memicu tiga letusan beruntun. Hindari bidang merah menjelang hantaman, lalu jauhi lingkaran yang masih menyala. Saat lawan **Tahan interupsi**, tebasan biasa masih memberi kerusakan tetapi tidak menghentikan serangannya. Coba `2` atau `R`.

Layar hasil menampilkan jumlah penjaga yang ditaklukkan, waktu aktif dan kombo terbaik. **Main Lagi** dan **Ulangi Dungeon** mengembalikan Arka ke Kebun Embun dengan HP, MP dan jurus siap pakai. Tidak ada progres permanen atau hadiah untuk mode ini.

## Kontrol

| Tombol | Aksi | MP · waktu tunggu |
| --- | --- | ---: |
| `A` / `D` atau `←` / `→` | Lari. Tahan `C` sambil bergerak untuk berjalan. | — |
| `Spasi`, `W` atau `↑` | Lompat. Tekan sekali lagi di udara untuk lompat ganda. | — |
| `E` / `Shift` | Dash searah gerak atau hadap / hindar ke belakang. Bisa di udara. | — |
| `Z` · Empat Arus | Tahan untuk kombo empat tebasan darat atau tiga tebasan udara. | Gratis |
| `X` · Belah Ombak | Tebasan berat disusul gelombang jarak jauh. | 10 · 1,6 dtk |
| `1` · Kilat Biru | Terjang menembus lawan, di darat atau udara. | 14 · 2,7 dtk |
| `2` · Taring Langit | Lontarkan lawan, lalu sambung dengan `Z`. | 16 · 3,5 dtk |
| `3` · Lotos Es | Tumbuhkan kristal es di bawah lawan. | 20 · 5 dtk |
| `4` · Pusaran Surya | Tiga putaran pedang yang mengenai kedua sisi Arka. | 24 · 6 dtk |
| `5` · Hujan Bintang | Tiga tombak jatuh di titik yang ditandai. | 28 · 8 dtk |
| `R` · Gerhana Fajar | Ultimate: kebal sesaat, lalu tebas area luas di depan Arka. | 50 · 15 dtk |
| `Esc` / `P` · `H` | Jeda atau lanjutkan · panduan. | — |
| `M` · `F` · `F3` | Bisukan · layar penuh jika didukung · renderer dan resolusi. | — |

**Layar sentuh:** geser tuas di kiri sedikit untuk berjalan atau lebih jauh untuk lari. Tombol di atasnya untuk hindar dan dash. Tahan tuas sambil mengetuk panah atas atau ikon serangan di kanan. Tahan ikon `Z` untuk kombo. Posisi mendatar memberi ruang lebih luas.

Mana pulih seiring waktu, saat serangan mengenai lawan, atau saat hindaran tepat waktu. Angka pada ikon menunjukkan sisa waktu tunggu. Ikon meredup bila MP kurang atau jurus hanya tersedia di tanah.

## Tampilan, suara dan penyimpanan

- Game mencoba WebGPU, lalu WebGL 2. Untuk memilih WebGL 2 langsung, buka [/?webgl](http://127.0.0.1:4187/?webgl). Opsi `?touch` menampilkan kontrol sentuh di PC. Pratinjau HTML dalam `srcdoc` memakai WebGL 2.
- **Pengaturan** tersedia dari menu utama dan jeda. Pilih **Ringan** atau turunkan resolusi bila perlu. Musik, efek suara, bisu dan guncangan kamera bisa diatur terpisah. Suara dimulai setelah interaksi. Pindah tab menjeda permainan.
- Hanya preferensi Taman Langit yang disimpan (`silvershard.langit.options`), jika browser mengizinkan. Muat ulang memulai sesi baru. Profil Petualangan lama tidak dipakai atau ditimpa.
- **Jejak Fajar 0.2** di menu membuka [mode klasik](http://127.0.0.1:4187/jejak-fajar.html), termasuk Lazuardi, inventaris, ekspor/impor karakter dan duel. Baca [panduan mode klasik](docs/jejak-fajar.md) untuk kontrol dan pemindahan profil.

## Pengembangan

```sh
npm ci
npm run build
npm test
npm run portable
```

`build` memeriksa TypeScript lalu memperbarui `source/play/game.js`. `portable` menghasilkan `dist/taman-langit.html`. Lihat [LANJUTKAN.md](LANJUTKAN.md) untuk peta kode, ekspor Blender, pengujian Chrome dengan keyboard/multisentuh dan pembuatan ZIP.

Arka Langit, animasi, arena, penjaga dan ikon berasal dari karya proyek Silvershard. Potret Arka dan sebagian ikon lama dibuat dengan bantuan alat gambar AI. Musik dan efek disintesis lewat Web Audio. Babylon.js 8.45.3 dan loader glTF memakai Apache 2.0; Plus Jakarta Sans, Cinzel dan Barlow Condensed memakai SIL OFL 1.1. Pertahankan lisensi dan `NOTICE.md` di `source/vendor/` saat membagikan paket.
