# Implementasi landing page asrama

Diperbarui: 26 Desember 2026. Keadaan kode sekarang; riwayat ada di git.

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
| `/pengaduan` | form nonaktif, belum mengirim apa pun |
| `/pengumuman`, `/profil-sr` | pengalihan |
| `/healthz` | hanya tanda hidup, tidak memeriksa RESORA |

- Akses CMS: `src/features/public-content/cms-client.ts` (validasi jawaban, tanpa cache, batas 5 detik), dipasok `source.server.ts`.
- Beranda mengisolasi sumber yang gagal; halaman daftar memakai `error.tsx` dengan tombol coba lagi.
- Konfigurasi: `CMS_API_BASE_URL` dan `SITE_URL` (lihat `.env.example`). Port 3003.
- Penempatan: `Dockerfile` standalone, Node 24. CI: lint, typecheck, test, build.

## Kontrak

- [CMS inti](landing-page-api-contract.md), [Fase 6](landing-page-phase6-api-contract.md), [OpenAPI](phase6-public-api.openapi.json). Semua endpoint berprefix `/api/v1/public/cms`.
- [Pengaduan](kontrak-api-pengaduan.md) (usulan) dan [rencana di RESORA](rencana-resora-pengaduan.md).

## Menguji

- `bun test`: kontrak, adapter, dan simulasi volume 1 tahun (`src/features/public-content/simulasi-1-tahun.test.ts`, data rekaan di memori).
- Simulasi tampilan: alat lokal `testing/` (tidak ikut git), `bun run build` lalu `bun testing/start.mjs`, buka `http://localhost:3010`.
