# Silvershard · Jejak Fajar

**Mode klasik 0.2.0.** Bawa Arka dari Kota Lazuardi ke tiga arena Jejak Fajar, atau pilih duel klasik di hutan Gerbang Fajar. Semua lawan dikendalikan komputer. Mode ini tetap tersedia dalam paket lengkap [Taman Langit](../README.md); kontrol dan progresnya berbeda.

![Arka berhadapan dengan Serigala Embun di Telaga Embun](../previews/jejak-fajar.webp)

## Main di PC

1. **Ekstrak seluruh ZIP.** Masuk ke folder yang berisi `mainkan.cmd`, `package.json` dan `source`.
2. Gunakan Node.js 22.18 atau lebih baru dan Chrome atau Edge dengan akselerasi grafis aktif. Semua aset untuk bermain sudah tersedia lokal. Tidak perlu `npm install`, Blender, atau akun.
3. Di Windows, klik dua kali **`mainkan.cmd`**. Biarkan jendela server terbuka selama bermain. Jika browser tidak terbuka, salin alamat dari jendela itu. Untuk berhenti, tekan `Ctrl+C` di jendela server.
4. Pilih **Jejak Fajar 0.2** di kiri bawah menu Taman Langit. Pilih **Petualangan** untuk mengembangkan karakter atau **Mulai Duel** (`Enter` dari menu klasik) untuk bertarung tanpa bonus perlengkapan. Gunakan tombol Kembali browser untuk kembali ke Taman Langit.

Alternatif lewat terminal dari akar proyek:

```sh
node source/serve.mjs 4187
```

Buka **http://127.0.0.1:4187/jejak-fajar.html**. `npm start` menjalankan server yang sama. Jika port sedang dipakai, ganti `4187` dengan port kosong pada perintah dan alamat. Jangan membuka `source/jejak-fajar.html` lewat `file://`.

## Petualangan pertama

1. Di **Lazuardi**, pilih **Terima** pada misi **Segel Nara** sebelum berangkat. Misinya opsional, tapi kemenangan sebelum menerima misi tidak dihitung untuk misi tersebut.
2. Coba **Jalur → Latih** pada Wira Surya untuk menambah serangan (45 koin). Di **Tempa**, bahan awal cukup untuk membuat **Sabit Bulan** (90 koin). Buka **Inventaris** (`I`) dan pilih **Pakai** untuk mengaktifkannya. Pindah jalur tidak menghapus peringkat.
3. Pilih **Normal → Masuk Dungeon**. Kalahkan Serigala Embun di Telaga Embun, Kumbang Bara di Kawah Bara, lalu Sunwarden di Menara Fajar. Setiap perpindahan ruang memulihkan 30% HP maksimum dan 40 MP, sampai batas maksimum. Lepas tombol saat KO lalu tekan lagi di ruang berikutnya.
4. Coba `1` untuk menerjang, `2` untuk melontarkan lawan, lalu tahan `Z` untuk menyambung di udara. Hindari serangan balik saat tanda seru muncul. Gunakan `3` saat sudah mendarat dan jurus siap.
5. Menang di ketiga ruang memberi XP, koin, bahan dan perlengkapan. Kembali ke kota dan tekan **Klaim** untuk memperoleh Segel Nara, 75 XP dan 100 koin sekali saja. Pasang hasil jarahan di Inventaris. Jika tumbang, ulangi dari ruang pertama tanpa kehilangan barang.

Tingkat **Sulit** memberi Zirah Senja; **Tantangan** memberi Bintang Jatuh. Perlengkapan hadiah yang sudah dimiliki berubah menjadi Inti Pijar. **Duel klasik** tetap terpisah: lawan Sunwarden hingga menang dua ronde tanpa pengaruh level, jalur, atau inventaris.

## Membawa karakter ke komputer lain

Petualangan disimpan di browser, **bukan di ZIP**. Sebelum berpindah browser, alamat, port atau perangkat, buka **Pengaturan → Ekspor karakter** dari menu utama atau kota. Simpan `silvershard-arka.json` secara terpisah. Di tempat baru, pilih **Pengaturan → Impor karakter**, periksa ringkasan lalu pilih **Ganti karakter**. Ekspor karakter lama di tujuan lebih dahulu bila masih diperlukan. Impor tidak menggabungkan dua karakter.

Sistem menyimpan level, koin, barang, perlengkapan, jalur, misi dan rekor. Ruang yang sedang dimainkan dan ronde duel tidak dilanjutkan setelah muat ulang. Jika browser menolak penyimpanan, ekspor sebelum menutup tab.

## Kontrol

| Tombol | Aksi |
| --- | --- |
| `A` / `D` atau `←` / `→` | Bergerak. Tahan `C` sambil bergerak untuk berjalan pelan. |
| `Spasi`, `W` atau `↑` | Lompat. Tekan lagi di udara untuk lompat ganda. |
| `Shift` / `E` | Hindar ke belakang / melesat mengikuti arah gerak atau arah hadap. |
| `Z` · Empat Arus | Tahan untuk empat tebasan beruntun. Bisa dipakai di udara. |
| `X` · Belah Ombak | Tebasan berat dan gelombang jarak jauh (12 MP). |
| `1` · Kilat Biru | Terjang menembus lawan, termasuk di udara (16 MP). |
| `2` · Taring Langit | Lontarkan lawan saat sudah dekat, sambung dengan `Z` (18 MP). |
| `3` · Gerhana Fajar | Kebal sesaat, lalu tebas area luas di depan Arka (50 MP). |
| `Esc` / `P` · `H` | Jeda dan lanjutkan · cara bermain. `Esc` juga menutup panel atau kembali dari kota ke menu. |
| `M` · `F` · `F3` | Suara · layar penuh jika didukung · renderer, resolusi, dan FPS. |

Saat tanah memerah, lompat atau hindari cakar sebelum menghantam. Serangan biasa dan hindaran tepat waktu memulihkan mana. Sunwarden lebih cepat membalas setelah Arka memenangi satu ronde. Angka pada ikon jurus menunjukkan waktu tunggu.

Di layar sentuh, gunakan tombol gerak dan ikon jurus. Gerakan dan serangan bisa disentuh bersamaan. Posisi mendatar memberi ruang lebih luas. Klik atau ketuk game agar browser mengizinkan audio.

## Tampilan dan pemecahan masalah

- **Pengaturan** tersedia dari menu utama atau saat jeda. Coba **Tinggi** terlebih dahulu. Pilih **Ringan** jika gerak tersendat; **Ultra** menaikkan batas resolusi dan meminta MSAA 4×. Kinerja bergantung pada browser, GPU dan driver.
- Game memilih WebGPU jika tersedia, lalu mencoba WebGL 2 jika inisialisasi WebGPU gagal. Bila ada masalah gambar, buka **http://127.0.0.1:4187/jejak-fajar.html?webgl**. Keduanya tetap merender arena dan karakter 3D.
- Jika gambar tidak muncul, periksa server, akselerasi grafis, serta dukungan WebGL 2. Jika game tiba-tiba dijeda, kembalikan fokus ke tab dan pilih **Lanjutkan**.
- Pengaturan dan karakter memakai kunci `silvershard.options` dan `silvershard.profile.v1` di `localStorage`. Jika progres terlihat kosong, periksa alamat dan port yang dipakai sebelumnya.
- `F3` menampilkan pembacaan saat berjalan di mode klasik. Angka ini tidak menggambarkan kinerja Taman Langit.

## Isi paket

| Lokasi | Isi |
| --- | --- |
| `source/jejak-fajar.html` dan `source/src/` | Game, kota, progres, pertarungan, input, HUD, audio, rendering 3D, efek dan arena. |
| `source/assets/` | Arka Fajar, ketiga penjaga, Arka versi lama, potret dan ikon jurus. |
| `source/art/` | Master Arka lama dan baru (`fajar/`), tekstur 4K/2K, rig, pose, skrip dan daftar klip. |
| `collaborators/` | Master dan skrip tiga penjaga, serta tekstur awal Nara. |
| `previews/` | Gambar referensi proyek. |
| `source/inspect.html` | Viewer klip, tulang dan wireframe. Buka `/inspect.html?asset=arka-fajar` untuk model klasik. |
| `test/` | Jalankan `npm test` dari akar proyek. |
| `server/` | Metadata prototipe daring yang belum selesai. Tidak dibutuhkan untuk bermain, belum ada layanan login atau party. |

Babylon.js 8.45.3 dan pemuat glTF disertakan di `source/vendor/` dengan lisensi Apache 2.0 dan `NOTICE.md`. Font Plus Jakarta Sans dan Cinzel disertakan dengan lisensi SIL Open Font License 1.1. Pertahankan berkas lisensi jika mendistribusikan paket. Model, animasi, tekstur dan gambar HUD berasal dari materi Silvershard; potret Arka dan ikon jurus dibuat dengan bantuan alat gambar AI. Musik dan efek suara disintesis di browser dengan Web Audio.
