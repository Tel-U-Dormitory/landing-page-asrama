# Implementasi landing page asrama

Diperbarui: 28 Desember 2026. Keadaan kode sekarang; riwayat ada di git.

## Susunan

```text
Browser → Next.js (server) → RESORA /api/v1/public/cms → DB
                          └→ URL media publik HTTPS
```

| Rute | Sumber |
| --- | --- |
| `/` | berita, kegiatan, pengumuman, halaman `asrama`, tur foto |
| `/berita`, `/berita/[slug]` | artikel; `?kategori=pengumuman` hanya daftar, tanpa detail |
| `/events`, `/events/[slug]` | kegiatan beserta foto dan video |
| `/prestasi` | prestasi, tanpa detail |
| `/asrama`, `/senior-resident` | gedung, SR, halaman terstruktur |
| `/pengaduan` | form laporan ke RESORA; 404 dan tidak ada di menu selama belum dikonfigurasi. Bila aktif, menu menyorotnya sebagai kartu "Ada isu sosial di asrama? Laporkan di sini", bukan butir menu biasa |
| `/pengumuman`, `/profil-sr` | pengalihan |
| `/healthz` | hanya tanda hidup, tidak memeriksa RESORA |
| `/verifikasi`, `POST /verifikasi/kirim` | gerbang reCAPTCHA v2; hanya aktif bila `RECAPTCHA_GATE_ENABLED=true`, selain itu dialihkan ke tujuan |

- Akses CMS: `src/features/public-content/cms-client.ts` (validasi jawaban, tanpa cache, batas 5 detik), dipasok `source.server.ts`.
- Beranda mengisolasi sumber yang gagal; halaman daftar memakai `error.tsx` dengan tombol coba lagi.
- Konfigurasi: `CMS_API_BASE_URL` dan `SITE_URL` (lihat `.env.example`). Port 3003.
- Pengaduan aktif bila `REPORTS_SHARED_SECRET` dan `REPORTS_EMERGENCY_CONTACT` terisi (`src/features/reports/config.ts`). Alamat endpointnya diturunkan dari `CMS_API_BASE_URL` (`/cms` menjadi `/reports`).
- Gerbang verifikasi (`src/proxy.ts`, `src/features/human/`): bawaan mati. Bila menyala, pengunjung tanpa cookie `tud_human` yang sah diarahkan ke `/verifikasi?next=<path>`. Token diperiksa ke `siteverify` Google di server, lalu cookie bertanda tangan HMAC (httpOnly, SameSite=Lax, Secure di produksi, 24 jam) dipasang. `next` hanya boleh path di situs ini. Tidak diperiksa: berkas statis, `robots.txt`, `sitemap.xml`, ikon, `/healthz`, serta crawler dan pengambil pratinjau link (dikenali dari User-Agent). Kunci kosong atau kunci uji Google di web online (`NODE_ENV=production` dan `SITE_URL` bukan localhost) mematikan gerbang dengan peringatan di log. Jawaban gerbang `Cache-Control: private, no-store`; CSP `frame-src` mengizinkan `www.google.com` dan `www.recaptcha.net`.
- reCAPTCHA di form pengaduan (`src/features/reports/human.ts`): kunci sama dengan gerbang, tidak bergantung pada `RECAPTCHA_GATE_ENABLED`. Token ditukar sekali lewat server action `verifyReportHuman` dengan cookie `tud_report` (HMAC, 10 menit, terikat `formKey` isian itu, dihapus setelah laporan tersimpan); `startUploads` dan `sendReport` menolak tanpa cookie itu. Di web online kunci kosong atau tidak sah membuat form tidak tampil dan kiriman ditolak; di lokal tanpa kunci form berjalan tanpa verifikasi. Batas per IP per 10 menit di memori proses: `REPORT_VERIFY_LIMIT` (bawaan 30) dan `REPORT_SUBMIT_LIMIT` (bawaan 15), hilang saat restart dan tidak dibagi antar-instance; RESORA tetap membatasi sendiri. Kena batas: pesan berisi waktu tunggu dan kontak darurat, isian tidak hilang.
- Penempatan: `Dockerfile` standalone, Node 24. CI: lint, typecheck, test, build.

## Kontrak

- [CMS inti](landing-page-api-contract.md), [Fase 6](landing-page-phase6-api-contract.md), [OpenAPI](phase6-public-api.openapi.json). Semua endpoint berprefix `/api/v1/public/cms`.
- [Pengaduan](kontrak-api-pengaduan.md) (`/api/v1/public/reports`) dan [rencana rilisnya](rencana-resora-pengaduan.md).

## Menguji

- `bun test`: kontrak, adapter, dan simulasi volume 1 tahun (`src/features/public-content/simulasi-1-tahun.test.ts`, data rekaan di memori).
- Simulasi tampilan: alat lokal `testing/` (tidak ikut git), `bun run build` lalu `bun testing/start.mjs`, buka `http://localhost:3010`.
