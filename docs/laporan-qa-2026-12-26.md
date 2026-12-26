# Laporan QA dev, simulasi 1 tahun

Tanggal 26 Desember 2026. Yang diperiksa: `dev` @ `ef4edc5`. Peran: PM dan reviewer.

## Keputusan

**Belum siap di-merge ke `main`.** Tata letak mobile dan desktop tidak menunjukkan kerusakan, tetapi ada penghambat produk dan verifikasi yang belum dilakukan. Kode aplikasi tidak diubah.

## Yang diuji

Data rekaan: 332 berita dan dokumentasi, 132 pengumuman, 76 prestasi, 150 kegiatan, 18 gedung, 180 SR (CMS tiruan).

| Pemeriksaan | Hasil |
| --- | --- |
| `bun test` | 59 lolos (termasuk 6 tes simulasi baru) |
| lint, typecheck, build | Lolos (lint: 2 peringatan di alat lokal `testing/`) |
| 27 alamat, termasuk halaman di luar batas dan slug salah | Status dan pengalihan sesuai |
| 200 permintaan beranda, 20 bersamaan, server lokal | Semua 200; rata-rata 115 ms, terlama 155 ms |
| 375px: beranda, menu, pengaduan, detail kegiatan | Tanpa geser samping, tanpa gambar rusak, menu tertutup dengan Escape |
| 1366px: beranda, pengaduan, berita, SR | Tidak ada kerusakan tata letak yang terlihat |
| CMS mati | Pesan galat dan tombol coba lagi tampil |
| Konsol browser | Tanpa galat di halaman yang dicek |

## Penghambat merge

| No | Temuan | Saran |
| --- | --- | --- |
| P1 | Menu "Pengaduan" membawa ke form mati, tanpa kontak pengganti atau darurat. Untuk isu pelecehan dan kekerasan, pelapor menemui jalan buntu (baru di `dev`) | Sembunyikan menu sampai backend ada, atau tampilkan kontak resmi |
| P2 | Belum diuji terhadap RESORA sungguhan, di HP asli (Safari iOS dan Chrome Android), dan belum ada UAT | Jalankan sebelum merge |

## Temuan tinggi

| No | Temuan | Saran |
| --- | --- | --- |
| T1 | "Kegiatan terbaru" dan `/events` mengurutkan tanggal paling jauh dulu (`cms-public-events.ts` RESORA), jadi agenda terdekat tenggelam dan yang akan datang tercampur yang lewat | Pisahkan mendatang (terdekat dulu) dan lewat |
| T2 | Isi pengumuman dan prestasi tidak bisa dibaca: hanya ringkasan, tanpa halaman detail | Tambah detail; percobaannya ada di `testing/simulasi-1-tahun` |

## Temuan sedang

| No | Temuan | Saran |
| --- | --- | --- |
| S1 | Detail berita dan kegiatan memakai judul dan deskripsi umum, tanpa gambar pratinjau, padahal ada tombol salin tautan; sitemap tidak memuat konten | `generateMetadata` per halaman, tambah URL konten ke sitemap |
| S2 | Logo PNG 469 KB (lebar 1039px) dimuat awal di setiap halaman untuk tampil setinggi 42px | Ganti WebP kecil |
| S3 | Gambar CMS tidak diperkecil (`unoptimized`), sedangkan editor boleh mengunggah 10 MB | Ukuran turunan di RESORA atau optimasi di situs |
| S4 | `/senior-resident` di 375px sepanjang sekitar 30 layar untuk 180 SR | Pilih gedung dulu, atau lipat per gedung |
| S5 | Header `X-Content-Type-Options`, `Referrer-Policy`, dan HSTS tidak dikirim situs; CSP belum mengatur `script-src` | Tambah di `next.config.ts` atau proxy |
| S6 | Form pengaduan belum punya `method="post"` dan `required`, gedung dari konstanta. Aman selama nonaktif | Ikuti [kontrak](kontrak-api-pengaduan.md#kewajiban-sisi-situs) saat diaktifkan |

## Temuan rendah

- `next`, `react`, `lenis` terkunci hanya oleh lockfile (`"latest"` atau rentang longgar di `package.json`).
- `bun audit`: 4 celah (`cross-spawn`, `minimatch`) di rantai ESLint, bukan kode yang berjalan.
- `README.md` masih menyebut kegiatan dan SR belum tersambung.
- Commit `47091c2` di cabang percobaan (belum di-push) mencantumkan AI, bertentangan dengan aturan proyek.

## Belum diperiksa

Tablet, pembaca layar, mode kurangi gerak, pemutaran video dan YouTube, Lighthouse, kontras warna terukur, Docker build.

## Syarat naik ke "siap"

1. P1 diselesaikan.
2. P2 dijalankan dan lolos.
3. T1 dan T2 diperbaiki, atau PM menerimanya tertulis.
