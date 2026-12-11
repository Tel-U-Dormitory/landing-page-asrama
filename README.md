# Landing Page Asrama

Website publik Next.js pada repository mandiri, terpisah dari backend/editor RESORA.
Integrasi berita/dokumentasi/pengumuman/prestasi melalui public read-only API, server-side,
no-store dan timeout 5 detik. Tidak ada fallback fixture atau konfigurasi alternatif.
Event/profil SR belum memiliki adapter API dan tetap kosong; kontrak Fase 6 sudah tersedia.

## Konfigurasi

Hanya .env aplikasi yang menjadi sumber konfigurasi, dibaca loader Next.js existing:

```dotenv
CMS_API_BASE_URL=http://localhost:3000/api/v1/public/cms
SITE_URL=http://localhost:3003
```

Nilai mengikuti .env yang ditentukan pengguna, bukan alamat default dalam kode.
Tidak ada credential DB/auth/R2 pada frontend. SITE_URL wajib di semua environment;
CMS_API_BASE_URL wajib saat request CMS. Jika konfigurasi hilang/tidak konsisten,
berhenti dan minta arahan pengguna; jangan membuat target, akun atau fallback sendiri.
File .env diabaikan Git dan Docker context; .env.example hanya template tanpa secret.

## Perintah existing

```sh
bun install --frozen-lockfile
bun run dev
bun run test
bun run typecheck
bun run lint
bun run build
```

Port dev/start frontend 3003. Build memakai Bun 1.4.3 dan Node 24, lockfile milik
repository ini. Dockerfile standalone berjalan non-root dan /healthz hanya liveness;
build tidak mengambil konten CMS. Tidak menyediakan Compose overlay atau launcher
pengujian yang mengganti environment/target API. Pengujian unit memakai mock in-memory,
tanpa memilih/mengubah database atau membuat credential aplikasi.

[Kontrak CMS inti](docs/landing-page-api-contract.md) ·
[Kontrak Fase 6](docs/landing-page-phase6-api-contract.md) ·
[OpenAPI Fase 6](docs/phase6-public-api.openapi.json).

## Dokumentasi implementasi dan handoff

[Implementasi aktual dan laporan Fase 0](docs/implementation.md) — peta delapan sumber, seluruh consumer foto, hasil test/check, defect dan batas verifikasi. Status historis pada dokumen awal tidak mengalahkan laporan ini.
