# Landing Page Asrama

Repository mandiri website publik Next.js. Panel editor dan backend CMS berada di
repository RESORA; source landing page tidak menjadi aplikasi workspace RESORA.
Branch integrasi: feat/cms-landing-page-integration pada masing-masing repository.

Gunakan runtime/package manager existing: Bun 1.4.3 dan bun.lock, serta Node 24 untuk build/container.

```sh
bun install --frozen-lockfile
bun run dev
```

Port development/start default 3002. Salin .env.example ke .env.local dan gunakan:

```dotenv
CMS_API_BASE_URL=http://127.0.0.1:3100/api/public/cms
SITE_URL=http://127.0.0.1:3002
PUBLIC_CONTENT_FIXTURES=0
```

CMS_API_BASE_URL dan SITE_URL dibaca server-only saat runtime. Jangan menaruh credential
DB/auth/R2 ke env landing. Berita/dokumentasi/pengumuman/prestasi memakai public CMS API,
no-store, timeout 5 detik dan tanpa fixture fallback. Event/SR belum memiliki adapter API;
kontrak perluasannya sudah siap, tidak mengklaim endpoint Fase 6 sudah diimplementasikan.

```sh
bun run lint
bun run typecheck
bun run test
bun run build
bun --no-env-file scripts/cms-landing-failures.ts
```

Failure probe memerlukan production build, membuat upstream sintetis dan proses Next
sementara pada :3103, lalu membersihkannya. Hasil disimpan di .local/cms-integration.
Tidak memerlukan DB, credential atau akses R2.

[Kontrak CMS inti](docs/landing-page-api-contract.md) ·
[Kontrak Fase 6](docs/landing-page-phase6-api-contract.md) ·
[OpenAPI Fase 6](docs/phase6-public-api.openapi.json).

## Container terpisah

```sh
docker build -t resora-cms-landing:container-test .
```

Build tidak memerlukan backend aktif atau env rahasia. Image standalone berjalan non-root;
/healthz hanya memeriksa proses landing, tidak tergantung CMS. Untuk deployment yang
sudah diotorisasi, docker-compose.yml memakai image immutable dan env runtime operator.
Overlay docker-compose.same-host.yml dapat menghubungkan network CMS existing pada
server yang sama. Server berbeda memakai API HTTPS dan media publik. Deployment tidak
dijalankan oleh workflow ini; TLS, ingress, rate limit, CORS upload CMS dan UAT tetap perlu verifikasi.

Integrasi lokal bersama tetap dapat dimulai dari checkout RESORA:

```sh
LANDING_REPO_PATH=/path/landing-page-asrama bun --no-env-file scripts/cms-local.ts landing
```

Path harus menunjuk checkout ini, bukan source yang disalin ke apps/landing.
RESORA mempertahankan pengujian lintas aplikasi melalui HTTP dan Docker build context
terpisah; kedua repository tidak saling mengimpor source atau berbagi node_modules.

Laporan pengujian lintas repository tersedia pada [repository backend RESORA](https://github.com/Tel-U-Dormitory/resora/blob/feat/cms-landing-page-integration/docs/modules/cms/cross-repository-verification.md).
