# Lintas Nusa — Tur Nusantara

Game balap dari dalam kokpit dengan 52,6 km jalan, 11 wilayah, dan 5 balapan.

## Unduh dan mainkan

1. Pilih **Code → Download ZIP** di GitHub, lalu ekstrak ZIP.
2. Buka **`index.html` di folder utama** dengan Chrome atau Edge. Jangan buka `src/index.html` karena itu templat.
3. Tekan **W** atau tahan **Gas** untuk mulai. Di HP, gunakan posisi mendatar.

File `index.html` sudah berisi seluruh game. Kamu bisa memindahkan file itu saja dan bermain tanpa internet atau instalasi. Jika tampilan tersendat, buka **Pengaturan → Kualitas grafis → Hemat**.

| Tombol | Fungsi |
| --- | --- |
| W / S | Gas / rem dan mundur |
| A / D | Belok kiri / kanan |
| Shift / Spasi | Nitro / rem tangan |
| M | Peta, GPS, dan pindah langsung |
| Q / E | Pilih jalur saat mendekati percabangan |
| R | Pandu otomatis saat menjelajah |
| B / C | Balapan / ganti cuaca |
| Esc | Jeda atau lanjutkan |

## Mengubah game

Kode sumber ada di `src/` dan aset siap pakai ada di `media/`. Untuk membangun ulang, gunakan Node.js 22 atau lebih baru:

```sh
npm ci
npm run build
npm test
```

Build menghasilkan `index.html` untuk bermain offline dan folder `game/` untuk server web statis. Jika mengubah `src/raster.c`, jalankan `bash build-cpu.sh` dengan Clang dan wasm-ld sebelum `npm run build`. Berkas `media/raster.wasm` sudah disertakan.
