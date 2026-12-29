# Verifikasi kotak aspirasi dan pengaduan

Diperbarui: 29 Desember 2026. Cabang `feat/aspirasi`. Perubahan dibiarkan di pohon kerja, tanpa commit, push, perpindahan cabang, atau deploy.

## Hasil

- `/aspirasi` mengirim saran, kritik, apresiasi, atau keluhan tanpa meminta nama/NIM. Tujuan seluruh asrama dikirim sebagai null; pilihan gedung berasal dari CMS. Isi diperiksa setelah trim, 10 sampai 2000 karakter, dengan penghitung dan galat per isian.
- Server action memakai kontrak terkunci, UUID per form, dan token server. Isian tetap saat galat, klik ganda dicegah di klien dan menggunakan kunci idempotensi yang sama. Sukses memindahkan fokus; tombol aspirasi berikutnya mengosongkan form dengan UUID baru.
- Cookie dan pembatas IP menggunakan mesin bersama, dengan instance dan scope terpisah untuk aspirasi dan pengaduan. Tes pengaduan yang sudah ada tetap lulus.
- Pengaduan memiliki empat butir informasi berikon, nomor kontak tetap terbaca, dan tombol WhatsApp dengan pesan awal sesuai permintaan. Kontak nonnomor tidak diberi tautan. Tombol berikon chat, tinggi minimal 44px, selebar kontainer di HP, dan tersedia ketika form tidak siap atau menampilkan galat.
- Unggah bukti kini menerima foto dan video sesuai keputusan lanjutan 29 Desember, dengan ikon unggah umum. Rincian implementasi dan pemeriksaan terbaru ada di [laporan bukti video](laporan-bukti-video-2026-12-29.md).
- Menu memakai dua kartu: pengaduan merah dominan, aspirasi putih berbingkai merah; keduanya berikon dan berpanah. Bertumpuk pada HP, berdampingan pada desktop, dengan gulir untuk layar pendek. Teks navigasi yang sebelumnya tersembunyi saat opsi kurangi gerakan aktif sudah diperbaiki.
- Info aspirasi memakai butir berikon dengan jarak rapat, mengikuti info pengaduan. Palet, huruf, bentuk tombol, dan komponen halaman mengikuti desain repo.
- Log argumen server action bawaan Next saat dev dimatikan. Saat uji ulang, log hanya menampilkan permintaan dan galat sumber tanpa isi kiriman. Kegagalan memuat skrip reCAPTCHA juga diteruskan ke pesan galat form.

## Perintah dan hasil

Tabel ini mencatat rangkaian aspirasi. Pemeriksaan sesudah tambahan video berjumlah 127 tes; hasil terbaru ada di [laporan bukti video](laporan-bukti-video-2026-12-29.md).

| Pemeriksaan | Hasil terakhir |
| --- | --- |
| `bun install --frozen-lockfile` | Lulus, 348 paket terpasang sesuai lockfile, tanpa dependensi baru. Percobaan sandbox gagal `EROFS accessing temporary directory`, termasuk setelah mencoba `BUN_TMPDIR=/tmp`; berhasil setelah izin eksekusi di luar sandbox |
| `bun run lint` | Lulus, exit 0 |
| `bun run typecheck` | Lulus, exit 0. Masalah tipe mock fetch pada pemeriksaan awal telah diperbaiki |
| `bun run test` | Lulus, 110 pass, 0 fail, 2754 expect, 21 berkas |
| `bun run build` | Lulus, exit 0; rute `/aspirasi` dinamis. Build sandbox sempat gagal `Could not parse output from TypeScript's --showConfig.`; build di luar sandbox berhasil |
| `git diff --check` | Lulus, tanpa masalah whitespace |
| Browser headless pada build produksi | Lulus pada 375x667 dan 1366x900, tanpa galat JavaScript pada alur utama |

Lint, typecheck, dan tes terakhir dijalankan paralel setelah perapian UI. Build dijalankan setelah typecheck agar pembangkitan tipe rute tidak bertabrakan. Browser dan server lokal memerlukan izin di luar sandbox; percobaan awal ditolak dengan `EPERM`/`Operation not permitted`.

## Cakupan browser

Google Chrome headless, Playwright yang sudah tersedia di komputer, tanpa memasang dependensi repo baru. RESORA tiruan berada di luar repo pada port 3193. Situs produksi uji memakai 3103 dan 3104 dengan konfigurasi rekaan lewat perintah, tanpa membuka atau menyalin `.env`, tanpa database.

Pada kedua ukuran layar diperiksa:

- Menu terbuka, kartu tidak dobel, susunan HP/desktop, Escape mengembalikan fokus ke tombol menu, dan mode kurangi gerakan.
- Aspirasi kosong, galat isian dari backend dengan teks tetap ada, batas laju dengan `Retry-After: 125` menjadi 3 menit, sukses dan perpindahan fokus, serta kiriman berikutnya memakai kunci baru.
- Dua event submit serentak menghasilkan satu panggilan backend. Tujuan seluruh asrama dan satu gedung dikirim dengan bentuk field yang benar.
- Pengaduan, URL WA, target tab baru, `rel`, ukuran sentuh, foto dengan nama panjang, serta galat pemuatan daftar gedung. Tidak ada luapan horizontal pada alur utama.
- Rahasia kosong: aspirasi 404, kedua kartu serta rute sitemap hilang. Rahasia ada tanpa kontak: hanya aspirasi aktif, termasuk sitemap dan menu satu kartu.
- Konfigurasi online tanpa kunci CAPTCHA: kedua form diblokir dan kontak WA pengaduan tetap tersedia.
- Kontak `Pos jaga`: teks tampil tanpa tombol WA.

Seluruh kode galat kontrak aspirasi diperiksa di unit test, termasuk layanan mati, timeout, JSON rusak, respons sukses tidak sah, konfigurasi hilang, validasi, dan pemisahan cookie/jatah kirim. Browser memeriksa galat isian dan batas laju; tidak seluruh kode galat diulang lewat browser.

Tangkapan layar akhir ada di:

```text
/tmp/claude-1000/s/790841982404/scratchpad/shots-landing/
```

Ada 32 PNG untuk rangkaian aspirasi awal, ditambah tangkapan bukti video di laporan terpisah. Rangkaian awal berawalan `375-` dan `1366-`: `menu-atas`, `menu-kartu`, `menu-nonaktif`, `menu-aspirasi-saja`, `menu-captcha-diblokir`, `menu-kontak-teks`, `pengaduan`, `pengaduan-gagal-muat`, `pengaduan-captcha-diblokir`, `pengaduan-kontak-teks`, `unggah-foto`, `aspirasi-kosong`, `aspirasi-galat`, `aspirasi-batas-laju`, `aspirasi-sukses`, dan `aspirasi-gagal-muat`. Tampilan utama dan variasi satu kartu/blokir diperiksa secara visual. Tangkapan penuh dapat menempatkan header tetap pada posisi gulir ketika gambar diambil.

Alat uji di luar repo:

```text
/tmp/claude-1000/s/790841982404/scratchpad/landing-resora-mock.mjs
/tmp/claude-1000/s/790841982404/scratchpad/check-landing.mjs
/tmp/claude-1000/s/790841982404/scratchpad/check-landing-production.mjs
```

## Tinjauan UX dan aksesibilitas

Prioritas utama: status kiriman terbaca, kendali mengirim aspirasi berikutnya, konsistensi kartu, pencegahan klik ganda, isian tetap saat gagal, dan pemulihan galat. Label terhubung ke isian; pesan dinamis memakai alert/status; isian salah diberi `aria-invalid` serta petunjuk; ikon dekoratif memakai `aria-hidden`; fokus sukses dan Escape diuji. Informasi dibagi menjadi butir singkat. Tidak ditemukan masalah tata letak yang menghalangi alur pada ukuran uji. Ini pemeriksaan terarah, bukan sertifikasi WCAG atau audit seluruh situs.

## Berkas berubah

| Bagian | Berkas |
| --- | --- |
| Halaman | `src/app/(public-site)/aspirasi/page.tsx`, `src/app/(public-site)/pengaduan/page.tsx` |
| Navigasi | `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/components/site/nav.ts`, `src/components/site/nav.test.ts`, `src/components/site/site-header.tsx` |
| Form dan visual | `src/components/site/aspiration-form.tsx`, `report-form.tsx`, `emergency-contact.tsx`, `form-icon.tsx`, `recaptcha-box.tsx`, `site.module.css` |
| Aspirasi | `src/features/aspirations/actions.ts`, `api.ts`, `api.test.ts`, `config.ts`, `human.ts`, `human.test.ts` |
| Verifikasi dan WA | `src/features/human/form.ts`, `src/features/reports/human.ts`, `whatsapp.ts`, `whatsapp.test.ts` |
| Konfigurasi | `next.config.ts` |
| Dokumen | `CONTEXT.md`, `docs/implementasi.md`, `docs/kontrak-api-aspirasi.md` (berkas dari koordinator, hanya status implementasinya disesuaikan), laporan ini |

## Belum diperiksa dan urutan rilis

Belum diuji dengan API RESORA asli/staging/produksi, kunci reCAPTCHA asli, perangkat HP asli, pembaca layar, atau unggahan R2 asli. Alur keyboard lengkap dan audit kontras seluruh situs belum dilakukan. Tidak ada migrasi, seed, atau perubahan database. README dan `.env` tidak diubah.

RESORA harus memasang migrasi dan API aspirasi sebelum situs dirilis karena `REPORTS_SHARED_SECRET` yang sudah terisi langsung mengaktifkan aspirasi. Kalimat privasi tentang reCAPTCHA tetap menunggu keputusan pemilik proyek di `CONTEXT.md`.
