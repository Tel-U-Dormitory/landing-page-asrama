# Verifikasi bukti foto dan video

Diperbarui: 29 Desember 2026. Cabang `feat/aspirasi`, perubahan belum di-commit atau dirilis. Keputusan menerima video menggantikan keputusan foto saja. Bentuk API mengikuti kontrak yang ditetapkan koordinator tanpa perubahan.

## Implementasi

- `src/features/reports/evidence.ts`: foto JPEG/PNG/WebP dengan batas masukan 25 MB seperti CMS. Penyiapan satu per satu memakai orientasi EXIF dari `createImageBitmap`, canvas WebP, sisi terpanjang 2048px, kualitas 0,85. Bila gagal atau hasil lebih besar, gunakan asli selama hasil akhir tidak melampaui 10 MB. Bitmap dan canvas dilepas setelah selesai.
- `video-metadata.ts`: MP4/MOV dibaca melalui header kotak, bukan arrayBuffer seluruh berkas. Kotak privat `udta`, `meta`, lokasi/perangkat langsung (`©xyz`, `©mak`, `©mod`, `©swr`, `loci`) dalam moov, trak, dan container turunannya diganti tipe menjadi `free` dan seluruh payload-nya dinolkan (`0x00`), dengan panjang sama. Data dan offset tidak digeser. Kotak extended-size serta mdat berukuran sampai akhir berkas didukung. Durasi dari mvhd maksimal 300 detik. Struktur terpotong, ambigu, terlalu dalam, atau tidak terbaca ditolak.
- `evidence-upload.ts`: SINGLE untuk foto, MULTIPART untuk video. Seluruh berkas yang belum punya sesi disiapkan berurutan lalu diminta sekaligus dalam satu panggilan batch `/uploads` (`startUploadBatch`). Potongan dikirim lewat Blob.slice, paling banyak tiga bersamaan, maksimum tiga percobaan XHR per potongan. Kegagalan mempertahankan sesi. Lanjutkan meminta parts baru dari server, hanya mengirim bagian yang belum tersimpan, lalu complete. COMPLETE yang belum berhasil bisa diulang. Progres mencapai 100% sesudah complete berhasil.
- `upload-session.ts` dan `actions.ts`: verifikasi normal tetap 10 menit. Setelah inisialisasi unggahan yang sah, cookie tambahan `tud_report_upload` berlaku paling lama satu jam untuk scope `report-upload:<formKey>`. Tidak diperpanjang oleh parts/complete atau sesi berikutnya. Start, parts, complete, dan kirim memeriksa sesi; parts/complete tidak mengambil jatah kirim. Kedua cookie laporan dihapus sesudah sukses. Cookie form lain tidak diterima.
- Form menyimpan isian dan berkas hanya di memori tab. Ada progres per berkas, pesan gagal, Lanjutkan unggahan, Unggah ulang untuk sesi kedaluwarsa, Hapus dan Ganti. Tidak menjanjikan kelanjutan setelah halaman dimuat ulang.
- Label, ikon unggah umum, format, batas ukuran/jumlah, dan butir retensi diperbarui untuk foto serta video. Tidak ada pratinjau blob, jadi CSP tidak diperluas.

## Pemeriksaan

| Pemeriksaan | Hasil |
| --- | --- |
| Lint | Lulus, exit 0 |
| Typecheck | Lulus, exit 0 |
| Seluruh tes | 127 pass, 0 fail; 2865 expect, 25 berkas |
| Sesudah membuang jalur pembatalan dan ikon lama yang tidak dipakai | Lint/typecheck lulus; 4 tes uploader terkait lulus |
| Build produksi | Lulus, exit 0 pada skrip gabungan terakhir |
| Diff | Dibaca ulang dari keluaran git asli; whitespace diperiksa dengan git diff --check |

Unit test meliputi batas ukuran/jumlah, pemilihan hasil kompresi, dimensi/rasio, moov depan dan belakang, mvhd v0/v1, extended size, mdat sampai akhir, struktur rusak, batas durasi, ukuran/offset tetap, tanpa membaca seluruh video, pembatas tiga pekerja, retry terbatas, kelanjutan dari server, SINGLE, complete tanpa bagian tersisa, nomor bagian tidak sah, serta cookie yang tetap sah sesudah menit ke-10 dan tidak berlaku sesudah satu jam atau untuk form lain.

Pengujian sementara tidak menyentuh `.env`, README, database, container, commit, push, atau deploy. Tidak ada dependensi baru. Konfigurasi uji rekaan mengikuti loader Next yang sudah ada melalui variabel proses.

## Browser dan bukti

Satu skrip menggabungkan build produksi, server tiruan, situs uji, browser, dan penghentian proses miliknya:

```text
/tmp/claude-1000/s/790841982404/scratchpad/verify-landing-all.mjs
```

Port lokal 3193 untuk RESORA/penyimpanan tiruan dan 3103 untuk situs. Browser Chrome headless 375x667 dan 1366x900. Skrip bukti:

```text
/tmp/claude-1000/s/790841982404/scratchpad/check-evidence-browser.mjs
```

Alur aspirasi kosong/galat/batas laju/sukses, menu, kontak WA, dan pengaduan dari pekerjaan sebelumnya juga diperiksa pada build ini, lulus pada kedua lebar. Rincian cakupan ada di [laporan aspirasi](laporan-aspirasi-2026-12-29.md).

Pengujian video pertama menemukan bahwa Chrome dapat mencoba ulang koneksi yang diputus pada lapisan transport. Jumlah permintaan yang dilihat server bukan jumlah pemanggilan XHR aplikasi. Alat uji diperbaiki untuk menghitung XHR langsung; tidak menambah timeout atau jumlah percobaan aplikasi. Jalur yang sudah lulus tidak diulang; putaran berikutnya hanya menjalankan bukti yang belum selesai setelah pembersihan kode terkait.

Hasil browser **lulus pada kedua lebar**:

- Foto JPEG buatan dengan EXIF orientasi 6 dikompres menjadi WebP lebih kecil, berdimensi 683x2048 pada berkas yang benar-benar diterima penyimpanan tiruan.
- Video berstruktur rusak ditolak sebelum membuat sesi video. Hapus foto tambahan dan Ganti video berfungsi; memilih video kedua ditolak tanpa menghilangkan bukti atau teks yang sudah ada.
- Video ISO BMFF buatan 12 MB diunggah dalam tiga bagian. Server sengaja memutus koneksi bagian 2. Bagian 1 dan 3 tetap tersimpan; aplikasi berhenti setelah tiga pemanggilan XHR untuk bagian yang gagal.
- Setelah koneksi dipulihkan, Lanjutkan memanggil parts sekali dan hanya mengirim bagian 2. Jumlah sesi unggah tetap dua (satu foto dan satu video), complete sekali, progres 100%, lalu laporan tersimpan dengan kode rekaan. Semua isian tetap ada.
- Pada lebar 375 moov berada di depan, pada 1366 di belakang. Hasil unggahan memiliki ukuran dan offset mdat yang sama; tipe kotak metadata terkait sudah menjadi free.
- Tidak ada luapan horizontal pada form bukti. Daftar, progres, galat, dan tombol kelanjutan diperiksa secara visual. Header pada tangkapan penuh mengikuti posisi gulir saat gambar diambil.
- Skrip menghentikan server situs dan RESORA tiruan miliknya setelah selesai, juga pada percobaan yang gagal.

Tangkapan layar ada di:

```text
/tmp/claude-1000/s/790841982404/scratchpad/shots-landing/
```

Tambahan bukti video berawalan `375-` dan `1366-`, masing-masing: `video-struktur-ditolak.png`, `video-progres.png`, `video-koneksi-putus.png`, `video-dilanjutkan.png`, dan `video-laporan-terkirim.png`. Total 10 PNG baru, selain 32 PNG rangkaian aspirasi/menu/pengaduan.

## Berkas dan dokumen

Berkas baru: `evidence.ts`, `evidence-upload.ts`, `video-metadata.ts`, `upload-session.ts` beserta empat berkas tesnya dalam `src/features/reports/`.

Berkas berubah: `src/features/reports/actions.ts`, `api.ts`, `api.test.ts`, `src/components/site/report-form.tsx`, `form-icon.tsx`, `site.module.css`, dan `src/app/(public-site)/pengaduan/page.tsx`. Penambahan sebelumnya untuk aspirasi/WA tetap di pohon kerja yang sama.

Dokumen diperbarui: `CONTEXT.md`, `docs/implementasi.md`, `docs/rencana-resora-pengaduan.md`, laporan aspirasi, dan laporan ini. Kontrak pengaduan terbaru ditulis koordinator, dibaca sebagai otoritas tanpa mengubah bentuknya.

## Belum diuji

RESORA/R2 asli, rekaman video HP dengan codec nyata, Safari/iOS/Android asli, pembaca layar, dan kunci reCAPTCHA asli. Uji cookie lewat 10 menit memakai waktu terkontrol di unit test, bukan menunggu unggahan nyata lebih dari 10 menit. Berkas video browser adalah ISO BMFF buatan untuk menguji struktur dan transport, bukan pengujian codec. Integrasi backend asli tetap wajib memeriksa isi/durasi, lokasi, dan CORS sebelum rilis. Sesi unggah tidak dipersistenkan melintasi muat ulang halaman.
