## Pembaruan Arena Senja — 23 Desember 2026

Integrasi pada langkah 1–5 di bawah sudah dikerjakan di `game/kokpit-blender` setelah `e01aacb`. Jangan kembali ke checkpoint lama. `src/festival.js` sudah ada, `media/raster.wasm` sudah dikompilasi ulang, dan `index.html` di root sudah memuat arena serta garasi. Lihat `README.md` untuk kontrol dan perintah build.

Sembilan tes lulus, termasuk simulasi satu putaran dengan sembilan gerbang. Chrome telah diuji dalam mode CPU/WASM, WebGL2 melalui SwiftShader, emulasi sentuh mendatar dan tegak, serta offline dari ZIP. Performa di HP fisik dan GPU perangkat keras belum diukur. Tetap gunakan cabang kerja; jangan merge ke `main` tanpa persetujuan.

## Catatan serah terima awal (arsip)

Lanjutkan pengembangan game web saya, Lintas Nusa — Tur Nusantara, dari checkpoint yang sudah ada. Jangan mulai dari nol.

Repo privat: https://github.com/theaamanager-tech/forzaweb
Branch kerja: game/kokpit-blender, commit 674e650c8554e933afc9573505fb42f57253f704.
Branch main: 7f37b35, versi stabil yang bisa dimainkan. Jangan timpa main. Jika kamu menerima ZIP, ekstrak dan gunakan folder yang berisi package.json. Jika punya akses GitHub, ambil branch kerja dengan git clone -b game/kokpit-blender https://github.com/theaamanager-tech/forzaweb.git

Tujuan saya: game mengemudi web dengan nuansa festival balap dan eksplorasi seperti Forza Horizon 6 sebagai referensi suasana, bukan salinan. Gunakan desain dan aset orisinal Indonesia. Kamera saat mengemudi WAJIB selalu dari dalam kokpit. Tampilan mobil di menu garasi boleh, jangan tambahkan kamera dari luar saat bermain. Antarmuka bahasa Indonesia, kontrol keyboard dan layar sentuh, ringan untuk browser PC dan HP. Pertahankan file HTML offline mandiri.

Kondisi saat diserahkan:
- Versi stabil punya 52,6 km total jalan, 11 wilayah, 5 balapan, GPS, cuaca, lalu lintas, nitro, spion, wiper, dan penyimpanan lokal. Jalan utama masih mengikuti jaringan rute, bukan bebas ke segala arah.
- Branch kerja menambahkan 3 mobil Blender (Aruna GT, Bara RS, Rimba X), roda, balon udara, refleksi bodi, garasi tombol G, karakter mesin dan instrumen berbeda. Model Blender ada di models/lintas-nusa.blend, skrip models/lintas.py dan models/photos.py, aset web di media/nusa.glb dan media/garage.webp. Tidak perlu Blender untuk menjalankan web.
- Model sudah sempat tampil di WebGL2 dan renderer cadangan CPU/WASM. Tampilan garasi juga sudah diperiksa. Integrasi arena yang dikerjakan setelah itu BELUM selesai dan belum diuji. index.html di root branch kerja masih hasil build stabil sebelumnya. Jangan menganggapnya sebagai hasil build fitur baru.

Kerjakan sesuai urutan:
1. Baca src/scene.js, src/arena.js, src/sim.js, src/ui.js, src/maps.js serta build.mjs. Pasang dependensi dengan npm ci (Node 22+). Saat ini src/scene.js mengimpor buildFestival dari ./festival.js, tetapi src/festival.js belum dibuat. Build sumber belum bisa selesai sampai modul ini dibuat.
2. Buat src/festival.js dengan export function buildFestival(scene, arena). Buat Arena Senja, pelataran pantai untuk bebas mengemudi 360° dan drift. Gunakan bounds, islands, gates, arena.target, arena.marks dari src/arena.js agar objek visual cocok dengan fisika. Titik awal x=0, z=-181, arah +z. Pakai ground/solid/props/light, material aspal 27, marka, pembatas, pulau bundar berpohon, gerbang aktif bercahaya, jejak ban, bendera, dan balon. Papan senja, heat, speed, ocean sudah ada di src/boards.js. Utamakan arena yang benar-benar bisa dimainkan, bukan dekorasi saja.
3. Drive.enterArena() dan leaveArena() sudah ada di src/sim.js, tetapi src/ui.js masih memanggil this.enterArena() yang belum didefinisikan. Sambungkan tombol garasi, T untuk masuk/keluar arena, tombol kembali dan reset yang bisa disentuh, Spasi atau tombol Drift di HP untuk rem tangan. Tampilkan skor, kombo, arah dan jarak gerbang berikutnya, rekor, dan radar khusus arena. Matikan pandu otomatis di sana. Pastikan kembali ke jalan memulihkan posisi dan GPS. Jangan izinkan pindah mobil di tengah balapan.
4. Perbaiki bayangan di menu garasi yang menutupi bagian bawah mobil (CSS #carArt:before, letakkan bayangan di belakang gambar). Cek fokus tab, rasio gambar dan tata letak di HP.
5. src/raster.c berubah setelah kompilasi terakhir. Bangun ulang dengan bash build-cpu.sh (Clang dan wasm-ld 18 tersedia pada mesin sebelumnya). Jalankan npm run build lalu npm test. Tambahkan tes untuk gerbang, skor drift, benturan, keluar arena dan pemilihan mobil. Uji langsung di browser: mode ?cpu dan ?gpu jika tersedia, keyboard, sentuh, layar mendatar dan tegak, serta buka index.html tanpa internet. node build.mjs --test hanya untuk debug, jangan dibagikan.
6. Berikan pratinjau web yang benar-benar bisa dimainkan, screenshot dari game dan ZIP berisi index.html karena saya sebelumnya gagal mengunduh lampiran HTML. Simpan kode di branch kerja, laporkan commit dan hal yang belum teruji. Jangan merge ke main tanpa persetujuan saya.

Jangan mengganti seluruh engine atau mengulang pembuatan model. Jika waktu terbatas, utamakan memperbaiki build, arena yang berfungsi, dan kontrol HP. Hindari pengeluaran tambahan yang tidak perlu; jangan mengaku bisa memantau saldo jika tidak punya akses.
