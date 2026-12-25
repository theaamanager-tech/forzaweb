# Lanjutkan Lazuardi · party dan kota

**Status: WORK IN PROGRESS, belum siap dimainkan.** Cabang `feature/lazuardi-party` berangkat dari `game/silvershard-taman-langit` commit `3d43968` (0.3.1). Tujuan: menerapkan 10 saran kota Lazuardi, alur dungeon, anime 2.5D, kombo bercabang, perlengkapan yang mengubah karakter, dan party daring.

## Kondisi kerja

- `npm test` pada `test/langit.test.js` dan `test/session.test.js`: 16/16 lulus setelah inti simulasi diubah.
- **`tsc --noEmit` masih gagal di `source/langit/main.ts:60`**: `new Session` kini memiliki parameter loadout dan pemanggil lama belum diperbarui. Bundle `source/play/game.js` dan `dist/` bukan hasil revisi ini. Jangan menganggap cabang ini siap rilis.
- `source/index.html` sudah berisi sebagian menu/town/party/result markup; CSS `source/langit/lazuardi.css` belum ada, dan `source/langit/main.ts`, `hud.ts`, `view.ts`, `input.ts` belum dihubungkan ke antarmuka baru. Input sudah mulai menerima `Input` dan meneruskan `lift`, tapi pemanggil `controls(...)` belum disesuaikan.

## Yang sudah ada

- `equipment.ts`: `Loadout` (level, jalur, peringkat, perlengkapan), validasi, statistik, dan keterangan talent.
- `session.ts`: input bercap tick + kursi (`TimedInput`), loadout per pemain, `sync(...)`; replay tetap deterministik.
- `dungeon.ts`: banyak pemain dan banyak lawan, target per pemain, tiga Serigala Embun pada Petualangan, gerakan/kombo bercabang, dan state peti. Simulasi sangat baru: perlu uji party menyeluruh dan penyesuaian AI, kamera, HUD, serta hadiah.
- `moves.ts`: `sweep` (Z–Z–X), `lift` (Z–Z–↑X), `airPlus`, dan deskripsi Panduan baru.
- `route.ts`: `highRoad` (jalur pijakan biru), `skyway`, `chestIsland`; `skyway.ts` membuat pijakan dan peti di Babylon.
- `input.ts`: meneruskan input ke antrean multiplayer dan mengenali arah atas untuk `lift`; masih perlu diuji di perangkat sentuh.
- `progress.ts`: Profil Lazuardi terpisah dari profil Jejak Fajar, klaim hasil sekali, salinan impor dari profil klasik, dan bukti klaim untuk party.
- `source/assets/lazuardi/`: ilustrasi kota/peta/karakter dan 16 sprite item. Semuanya aset orisinal terpisah dari jejak Fajar; belum dihubungkan ke `scripts/portable.mjs` atau aset web.

## Yang belum selesai

- Server party sungguhan, undangan/kode, pertandingan otomatis, sambung ulang, dan otorisasi hasil di server **belum dibuat**. Subagent transport berhenti karena kredit sebelum menghasilkan berkas.
- Lapisan visual/suara 2.5D dan perubahan siluet pedang pada model 3D **belum dikerjakan**. Subagent visual berhenti karena kredit sebelum menghasilkan berkas.
- Hub kota yang dapat dijelajahi, pilihan area, HUD banyak pemain, kamera multi-lawan, panel inventaris/tempa/misi, perlengkapan yang mengubah Arka di renderer, hadiah di hasil, dan impor/ekspor profil belum dihubungkan.
- Dokumentasi fitur yang sudah ada dan `scripts/playtest.py` masih untuk mode satu pemain 0.3.1.

## Langkah berikutnya

1. Perbaiki pemanggilan `new Session` dan `controls` di `main.ts`; hubungkan `Progress`, kota, peta, inventaris, misi, serta renderer `view.ts`/`hud.ts` untuk daftar pemain/lawan.
2. Selesaikan jalur pijakan biru, tabrakannya, peti, penilaian, dan hadiah. Uji ulang `npm test`; tambahkan uji khusus loadout, combo baru, peti, party.
3. Buat transport party (disarankan WebSocket dengan server otoritatif memakai `Session` + `Session.sync`), lalu uji 2–4 klien nyata, putus-sambung, dan klaim sekali.
4. Perbarui `scripts/portable.mjs` untuk aset baru dan lisensi jika diperlukan; uji WebGL 2/WebGPU, desktop, ponsel, offline, sebelum rilis.
