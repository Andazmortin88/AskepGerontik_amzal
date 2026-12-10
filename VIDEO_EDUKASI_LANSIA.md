# Video edukasi lansia — 10 Desember 2026

Landing `portal.html` memiliki menu desktop/HP dan bagian publik `#video-edukasi-lansia`. Koleksi awal berisi 36 video/Shorts yang ditemukan pada kanal `https://www.youtube.com/@andazmortin` tanggal 10 Desember 2026. Judul dan ID mengikuti hasil kanal; durasi hanya ditampilkan bila tersedia. Materi di luar edukasi kesehatan tidak dimasukkan.

Tujuh topik: aktivitas/pencegahan jatuh, diabetes, hipertensi, tidur/kesehatan mental, perawatan harian, pengkajian lansia, dan tanggap darurat. Pencarian, topik dan format digabung sebagai filter. Enam kartu pertama memiliki tautan YouTube statis yang dapat digunakan tanpa JavaScript; JavaScript menambah pencarian, halaman bertahap dan pemutar dialog.

Iframe `youtube-nocookie.com` hanya dibuat setelah klik Putar video, lalu dihapus ketika dialog ditutup. Thumbnail YouTube dimuat secara lazy. Tombol Tutup, Escape dan pengembalian fokus tersedia; tautan tonton langsung tetap tersedia apabila YouTube membatasi embedding. Tidak ada autoplay saat membuka landing. Pengujian browser menggunakan respons iframe tiruan sehingga tidak diklaim membuktikan playback seluruh video YouTube.

Katalog adalah pilihan editorial tersimpan, bukan sinkronisasi otomatis kanal. Video baru dapat ditambahkan di `education-videos-data.js`, lalu jalankan `node build-education-gallery.cjs`. Skrip build idempotent. Tidak diperlukan API key atau perubahan database untuk galeri ini. Tidak ada video yang diunggah ulang atau dibuat dalam pekerjaan ini.

Validasi: pengujian katalog/filter/fallback pada `tests/education-videos.test.cjs`, dan pengujian interaksi serta lebar 320/390/768/1440 pada `qa/education-browser.cjs`. Pipeline juga menjalankan regresi aplikasi yang sudah ada. Screenshot hanya berisi landing publik dan data sintetis QA.

## Pembersihan data uji yang diminta pengguna

100 peserta `Mahasiswa Uji 001–100` / `UJI0001–UJI0100` dalam batch uji yang telah diperiksa dihapus beserta 100 penugasannya, satu review uji dan dua profil praktik uji. Tiga dokumen portofolio uji, versi/operasinya dan tiga entri arsip PDF uji juga dibersihkan agar tidak muncul kembali saat akun didaftarkan sebagai peserta nyata. Akun autentikasi, profil dosen dan catatan keamanan login dipertahankan. Pembersihan entri arsip aplikasi ini tidak diklaim sebagai penghapusan fisik blob Storage.

Sesudah penghapusan, peserta dummy, dokumen uji dan entri PDF uji yang ditargetkan berjumlah nol. Data versi awal tetap 54 mahasiswa dan 108 baris pengkajian. Fingerprint seluruh tabel demografi, butir, ringkasan instrumen, askep dan dokumen final nyata identik sebelum/sesudah. Data pasien, identitas akun uji, dan cadangan pemulihan tidak dimasukkan ke repository publik.
