# Review alur masuk dan menu V6 — 10 Desember 2026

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
