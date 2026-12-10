# Review alur masuk dan menu V6 — 10 Desember 2026

Pemeriksaan ulang ini dilakukan sebagai tahap terpisah oleh pelaksana yang sama, bukan oleh auditor eksternal. Baseline adalah `main` pada commit `5b27b18a01dc7ec62fcae07e83b135d419d5507d`; target perubahan ada pada PR #9. Target penerimaan: mahasiswa mengisi lima kelompok identitas/pilihan sebelum aktif, dosen melewati form, seluruh menu tetap tersedia, data lama utuh, dan proses masuk memiliki indikator serta pemulihan kegagalan.

## Temuan dan hasil pemeriksaan ulang

| Temuan | Dampak | Status dan bukti |
|---|---|---|
| Akun baru tanpa roster tertahan pada dashboard lama | Tinggi: mahasiswa tidak dapat memulai | Diperbaiki; browser menguji masuk → profil → dashboard V6 |
| Pilihan kelompok berasal dari data dummy dan menunggu persetujuan | Tinggi: pendaftaran tidak dapat selesai setelah dummy dibersihkan | Diperbaiki; grup 1–10 dan tiga program tetap, aktivasi atomik |
| Seluruh ruang dosen disembunyikan ketika roster kosong | Tinggi: menu tampak hilang | Diperbaiki; seluruh 22 menu diuji pada kelas kosong |
| Kelas kosong berulang kali meminta monitoring | Sedang: beban server dan tampilan tidak stabil | Diperbaiki; fixture browser memastikan tidak ada loop |
| Portofolio mahasiswa diminta dua kali saat masuk | Sedang: menambah jeda login | Diperbaiki; browser memastikan tepat satu pemuatan |
| Tombol PDF header tidak mempunyai ID yang dirujuk pengontrol akun | Sedang: laporan kosong dapat dibuka tanpa peserta terpilih | Diperbaiki; uji browser memastikan tombol disembunyikan saat kelas kosong |
| RPC profil lama masih tersedia bagi browser | Sedang: alur lama dapat meminta verifikasi kembali | Diperbaiki; izin eksekusi authenticated dicabut, RPC baru service-only |
| Tidak ada indikator transisi yang memadai | Sedang: proses masuk tampak berhenti | Diperbaiki; loading bermerek, reduced motion dan pemulihan koneksi |

## Evidence registry

| Pemeriksaan | Lingkungan dan bukti | Status |
|---|---|---|
| Unit, model, sinkronisasi, otorisasi, profil dan ekspor | Node lokal dan CI; `node --test tests/*.test.cjs`, 160 kasus | Lulus |
| Profil baru, NIM ganda, semua menu, kelas kosong, error server | Chromium CI; `qa/onboarding-browser.cjs`, 320/390/1440 px | Lulus pada kandidat; pengujian akhir mengikuti commit terakhir PR |
| PDF asli, teks 17 instrumen, CSV/XLSX dan dashboard dua peran | Chromium CI; `qa/release-browser.cjs` | Lulus |
| Galeri video dan landing desktop/mobile | Chromium CI; `qa/education-browser.cjs`, 320–1440 px | Lulus |
| Pendaftaran atomik, keaktifan, NIM, pemilik, revisi dan izin fungsi | Transaksi database yang di-rollback, tanpa fixture tersisa | Lulus |
| Data klinis lama | Hitung langsung tabel sumber: 54 pemilik, 108 demografi/askep, 54 FINAL | Dipertahankan |
| Advisor database setelah migrasi | Security/performance/health lengkap | Tidak ada temuan kritis; catatan di bawah |
| Google login interaktif dua akun nyata | Memerlukan sesi Google pengguna; tidak dipalsukan sebagai uji nyata | Belum diuji ulang |

Advisor masih mencatat perlindungan sandi bocor belum aktif. Alur yang diuji menggunakan Google, tanpa pendaftaran sandi aplikasi. Jika login sandi diaktifkan kelak, aktifkan [perlindungan sandi Supabase](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). Tidak ada perubahan provider login pada rilis ini.

## Perubahan

- Google login mengarahkan mahasiswa langsung ke V6. Akun baru wajib menyimpan nama, NIM, pembimbing, kelompok 1–10, dan program D3/Ners Reguler/Ners RPL.
- Penyimpanan mengaktifkan mahasiswa sekaligus menetapkan pembimbing. Tidak ada antrean persetujuan dosen. Email dan identitas pemilik berasal dari sesi Google yang diverifikasi server.
- Akun dosen mengikuti daftar peran resmi server dan melewati form mahasiswa. Dashboard dosen tetap terbuka ketika daftar bimbingan kosong.
- Navigasi mahasiswa mempertahankan 18 menu. Dosen memiliki 22 menu, termasuk pembacaan portofolio terpilih, monitoring, isian belum lengkap, review, PDF, komentar, ekspor dan referensi. Isian mahasiswa pada akun dosen hanya dapat dibaca.
- Kelompok tidak lagi diambil dari roster dummy. Form profil menyediakan sepuluh kelompok tetap.
- Hilangkan satu pemuatan portofolio berulang, hentikan siklus permintaan pada kelas kosong, dan muat pustaka Excel hanya saat diperlukan.
- Loading bermerek Askep Gerontik mengikuti proses nyata, mendukung reduced motion, dan menampilkan tautan pemulihan setelah 25 detik. Tidak ada jeda animasi yang sengaja dipaksakan.

## Keamanan dan data

- NIM dipertahankan sebagai teks, termasuk nol di awal; duplikasi antar akun ditolak. Mengetahui NIM pada daftar impor tidak memberi hak mengambil alih akun.
- RPC pendaftaran hanya dapat dipanggil service_role melalui Edge API. Browser tidak dapat menentukan pemilik, email, atau peran. RPC lama yang mewajibkan verifikasi manual dinonaktifkan untuk browser.
- Penyimpanan profil, keaktifan dan penugasan dosen bersifat atomik. Revisi mencegah penimpaan perubahan dari perangkat lain, dan percobaan ulang identik tidak membuat peserta ganda.
- Uji integrasi database memakai transaksi yang di-rollback: aktivasi, duplikasi, identitas, kelompok, pembimbing, revisi, penugasan ulang, kepemilikan NIM impor dan izin fungsi lulus. Tidak meninggalkan dummy baru.
- Data lama tetap: **54 mahasiswa, 108 demografi, 108 askep, 14.148 jawaban instrumen, 1.836 ringkasan instrumen, 54 dokumen FINAL**. Tidak ada migrasi/penghapusan pada tabel data klinis lama.

## Validasi dan batas

160 pengujian Node lulus. CI browser menguji profil baru, pemulihan NIM ganda, profil tersimpan, akun dosen tanpa peserta, seluruh menu, tampilan PC/HP, animasi reduced motion, galeri 36 video, serta PDF/CSV/XLSX. Hasil akhir CI dicatat pada PR #9.

Login Google interaktif dengan dua akun nyata sekaligus belum diuji ulang pada perubahan ini; pengujian browser menggunakan sesi sintetis. Tidak ada pesan email/WhatsApp nyata yang dikirim. Konfigurasi pengiriman otomatis tetap memerlukan kredensial yang telah dibahas sebelumnya.

Pendaftar baru masih menggunakan kode periode internal yang sudah ada, `uji-v7`, agar tidak memutus portofolio. Kode ini bukan penanda data dummy. Penetapan tahun/stase aktif yang bisa diatur admin dapat menjadi pembaruan tersendiri.
