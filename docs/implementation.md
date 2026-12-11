# Implementasi Landing Page Asrama

Diperbarui: **9 Desember 2026 (WIB), P00/Fase 0 audit & baseline**.
Dokumen ini sumber implementasi aktual dan handoff konsumen. Kontrak menyatakan bentuk
wire/target, bukan bukti endpoint tersedia. Roadmap: `docs per sistem/CMS/resora-landing-integration-prompts.md`
di root workspace. [Indeks laporan fase](../../docs%20per%20sistem/CMS/README.md).
[Audit backend CMS](../../resora-v2/docs/modules/cms/implementation.md#11-fase-0--audit-dan-baseline-integrasi-9-desember-2026).

## 1. Status, target dan batas audit

**PASS untuk acceptance audit P00; readiness aplikasi belum PASS.** Delapan sumber,
consumer, kekurangan API/UI, risiko foto/media, test dan keterbatasan dicatat. Tidak
mengklaim integrasi live, build sukses, browser/UAT, R2, video, atau deployment.
P01 hanya boleh dimulai sesudah review PM. Tidak ada fitur, schema, dependency, env,
database atau storage yang diubah di P00; hanya dokumentasi.

HEAD awal `14f9562e4eb64bf4c9a41ad15ab703ce38741f63`, branch existing
`feat/cms-landing-page-integration`, working tree awal bersih. Backend diperiksa di
sibling checkout `resora-v2`, bukan `resora/` atau `redesign-resora/`.
Link lintas repository dalam dokumentasi ini memakai susunan sibling workspace;
bukan klaim branch remote sudah memuat hasil audit. Tidak ada commit/push/merge.

Target roadmap terbaru: CMS pemilik kegiatan editorial manual, bukan Events operasional.
Semua gedung aktif dan SR aktif pada roster periode berjalan otomatis berasal dari
Identity melalui public interface backend, tanpa profil duplikat/approval/toggle individu.
Informasi hanya tiga key tetap; tur foto melayani seluruh consumer termasuk dekorasi.
YouTube dan upload video masuk scope roadmap, tetapi belum ada pada kode konsumen.
Navigasi, CTA, footer, layout, font, dan animasi tetap milik frontend.

## 2. Arsitektur dan sumber aktual

Next.js App Router/React, standalone build, font lokal Figtree/Anton. Halaman server
mengambil repository domain; komponen klien menangani interaksi/animasi. Tidak ada
import package DB/backend RESORA atau database landing. Frontend dan backend adalah
repository serta proses/container terpisah.

| Kelompok | Route/consumer | Field model/DTO | Sumber aktual → target |
| --- | --- | --- | --- |
| Berita/dokumentasi | `/` (4 kandidat:1 unggulan +maks 3 lain), `/berita`, `/berita/[slug]` | slug,title,summary,publishedAt,thumbnail; detail body/gallery | `public-content/source.server.ts` → `cms-client.ts` → REST CMS, sudah wired. |
| Pengumuman | `/` maks 3, `/berita?kategori=pengumuman`; `/pengumuman` redirect | slug,title,summary wajib,publishedAt | REST CMS sudah wired; tanpa detail pengumuman. |
| Prestasi | `/prestasi` | slug,title,summary,publishedAt,thumbnail | REST CMS sudah wired; tanpa detail prestasi. |
| Kegiatan | `/` maks 3, `/events`, `/events/[slug]` | slug,title,summary,startsAt; detail description | Repository `list()` selalu[], `find()` undefined → target CMS editorial `/api/public/events[/{slug}]`. Tidak ada foto/video/lokasi di renderer existing. |
| SR | `/senior-resident`, `/asrama` membaca daftar untuk link gedung | slug,name,role,buildingSlug,buildingName,periodLabel | `senior-residents/source.server.ts`: buildings/list selalu[] → Identity melalui API RESORA. |
| Gedung | `/asrama` BuildingExplorer; filter `/senior-resident?gedung=` | slug,name,campusCode,officialName,group; target sortOrder | Explorer memakai18 konstanta `site-content/buildings.ts`; filter SR masih[]. Target katalog semua gedung aktif, tidak diturunkan dari daftar SR. |
| Informasi | `/` dorm-life/sr-organization; `/asrama` keduanya; `/senior-resident` sr-roles | slug halaman, section.key,intro,ordered items{title,text} | `site-content/content.ts` → target `/api/public/cms/pages/{slug}`. |
| Tur foto | Beranda, CinematicHero/AerialStory/CloseUps, cover halaman dan footer | image{url,alt,width,height},title,narrative,focus,sortOrder; aerial/closeUps | `site-content/story.ts` dan aset lokal → target `/api/public/cms/photo-tours/asrama`. |

Route `/profil-sr` redirect ke `/senior-resident`, mempertahankan query gedung dan anchor.
`/healthz` hanya liveness, tidak memverifikasi dependency CMS/DB/R2. Detail berita/event
memakai notFound hanya untuk undefined; kegagalan sumber harus tetap error.

## 3. Transport CMS yang sudah dipasang

`src/features/public-content/cms-client.ts` factory dependency-injected agar dapat diuji;
`source.server.ts` server-only memasok `process.env.CMS_API_BASE_URL` saat request.

| Permintaan di bawah CMS_API_BASE_URL | Konsumen |
| --- | --- |
| `contents?section=ARTIKEL&categories=BERITA,DOKUMENTASI&page=…&pageSize=…` | Berita/dokumentasi; homepage size 4, daftar default 12 |
| `contents?section=ARTIKEL&category=PENGUMUMAN&page=…&pageSize=…` | Pengumuman; homepage size 3, daftar default 12 |
| `contents?section=PRESTASI&page=…&pageSize=…` | Prestasi default 12 |
| `contents/{slug}` | Detail berita/dokumentasi saja; slug pengumuman/prestasi tidak diterima route berita |

Taxonomy belum dipanggil landing. Page/pageSize dibatasi1..10000 dan1..50. Respons
list `items/page/pageSize/total` divalidasi; wire `section/category/updatedAt` wajib
valid meski tidak ditampilkan. Summary boleh null pada berita/prestasi, tetapi pengumuman
membutuhkan summary string dari backend. PublicImage HTTPS tanpa credential/query/fragment,
width/height integer positif; alt core masih boleh kosong. Detail body plain text;
React tidak menjalankan HTML. Mapper memproyeksikan field, tidak menyebarkan backend record.

Fetch: no-store, credentials omit, redirect error, timeout 5000 ms. Detail404 menjadi
undefined; HTTP/proxy gagal, JSON rusak, invalid DTO, network/timeout/env invalid tetap
error sumber. Logging adapter hanya kode/status. Beranda memakai safeLoad terpisah
untuk event/berita/pengumuman, membedakan empty dari failed. Daftar/detail konten punya
error boundary dengan retry; jangan melaporkan outage sebagai404/empty sukses.
`/asrama` dan `/senior-resident` belum punya adapter baru/error isolation domain yang
sudah diuji. Force-dynamic dan detail/pagination tanpa prefetch dipertahankan.

Pagination berita/prestasi tersedia; query pengunjung malformed dinormalisasi, kategori
dipertahankan, halaman di luar batas diarahkan ke halaman terakhir. EventRepository
sekarang `list()` tanpa argumen, `/events` merender seluruh hasil; contract target event
berpaginasi belum wired. P01 perlu menyelaraskan interface, bounds dan homepage max3.

## 4. Inventaris hardcoded, fixture dan aset

| Lokasi | Isi | Perlakuan berikutnya |
| --- | --- | --- |
| `site-content/content.ts` |3 intro +masing-masing3 judul kartu: Hunian dan fasilitas/Kegiatan penghuni/Kehidupan bersama; Struktur organisasi/Departemen/Senior Resident per gedung; Peran Senior Resident/Tanggung jawab/Batasan dan kewenangan. Text kartu belum terisi. | Bootstrap terkontrol tiga key; jangan mengarang teks resmi atau menimpa edit editor. |
| `site-content/buildings.ts` |18 metadata gedung A–F lalu1–12, slug `gedung-{kode lowercase}`, campus B01–B06/A01–A12, nama resmi Dana/Dona/Enggano/Enu/Fani/Fanildo/Laag/Larat/Leti/Liki/Lingian/Liran/Sambit/Sebetul/Sekatung/Sekel/Sebelas/Duabelas, kelompok Putra/Putri. | Reconcile Identity; source code matches18 kode. Identitas/status milik Identity; metadata yang tidak ada saja dapat CMS kelola. Runtime DB belum dibandingkan. |
| `site-content/story.ts` |4 aerial,4 closeUps; URL lokal, alt/focus/title/narrative dan urutan array. | Import delapan aset terpakai dan metadata secara idempotent setelah desain P01/P05. |
| `public-content/fixtures.ts`, `repository.ts`; `senior-residents/fixtures.ts`, `mapper.ts` | Data sintetis, filter/mapping lama dan tes | Tidak diimport runtime source. Tidak ada flag fixture yang mengaktifkan source produksi/dev sekarang. Tidak boleh fallback diam-diam. |
| `senior-residents/mapper.ts:isAssignedOn` | Date parsing dan end+24 jam fixture | Bukan aturan periode backend; jangan reuse sebagai sumber eligibility publik. Identity memakai kalender Jakarta inklusif. |
| `assets`, nav/header/footer, scene objects, judul/CTA | Brand/logo/font/layout/dekorasi statis | Tetap frontend; foto tur di dalamnya tetap dinamis. Tidak dipindah seluruhnya ke CMS. |

File tur foto lokal (byte size dan SHA256 prefix16; bukan hasil upload R2):

| File di public/asrama | Bytes | SHA256 prefix | Pemakaian story |
| --- | ---: | --- | --- |
| udara-1.jpg |372011|d89eb312ec57b97b| aerial0 |
| udara-4.jpg |383698|8b47bb9bfc00dbff| aerial1 |
| udara-2.jpg |281288|4b4ae33bbe5bb4b9| aerial2 |
| udara-3.jpg |222207|f613dd3bc5523d68| aerial3 |
| dekat-1.jpg |230438|5cac0fbaf58efee5| closeUps0 |
| dekat-2.jpg |149564|e5b44946f4ec17d0| closeUps1 |
| dekat-3.jpg |110718|17d512d54a13f053| closeUps2 |
| dekat-4.jpg |160861|2c5b6ebe99033b86| closeUps3 |
| dekat-1.jpeg |167502|e3a366e0bb783a3d| Tidak dirujuk story |
| dekat-4.jpeg |102028|8d69b4bfb6ce7437| Tidak dirujuk story |

Dua file jpeg bukan identik-byte dengan jpg bernama serupa; jangan otomatis mengimpor
atau menghapusnya. Tidak ada penyalinan/penghapusan/upload aset di P00.

## 5. Seluruh consumer foto dan mismatch minimum

Audit seluruh import runtime `site-content/story` menemukan lima file berikut:

| File | Akses dan dampak |
| --- | --- |
| `components/site/scenes.tsx:10,92,97` | HomeScenes menggabungkan aerial[0..3] dan closeUps[0..3]; konfigurasi objects merujuk p0..7, dereference `.src/.focus` tanpa guard. Membutuhkan4/4 pada implementasi sekarang. |
| `app/(public-site)/page.tsx:41,44` | Dekorasi kabar: aerial[2],closeUps[0]. |
| `components/site/cinematic-sections.tsx:14,26,27,76,111` | CinematicHero aerial[0],closeUps[1],aerial[2]; AerialStory/CloseUps map seluruh grup. |
| `components/public-content/ui.tsx:10–14` | Cover asrama aerial[0],berita aerial[1],prestasi closeUps[1],SR closeUps[2],event closeUps[0]. Cover SR sudah membutuhkan3 closeUps. |
| `components/site/site-footer.tsx:25–26` | Dekorasi CTA footer closeUps[3],aerial[1]; membutuhkan4 closeUps dan muncul lintas halaman. |

OpenAPI `PhotoTour` menetapkan minItems aerial 3/closeUps 2, sedangkan semua consumer
existing secara kolektif membutuhkan4/4. Test `phase6-contracts.test.ts` mengecek3/2
namun memakai fixture4/4 dan hanya membuktikan indices2/1; **tidak membuktikan renderer
aman pada ukuran minimum**. Ini defect kontrak/consumer yang terverifikasi statis,
belum reproduksi browser. Tidak ada fix P00. P01/P08 harus menangani minimum, grup
lebih besar, kosong/unpublished/unavailable pada semua consumer, bukan hanya tur `/asrama`.

`ContentImage` untuk CMS existing memakai unoptimized; mayoritas foto tur/cover/scene/footer
memakai Next Image optimized. `next.config.ts` belum punya remotePatterns. Menyatakan
semua remote image siap karena unoptimized adalah keliru. Strategi host/media perlu
ditetapkan sebelum wiring; jangan membuka host wildcard atau menganggap8 aset selalu ada.

## 6. Kontrak, konfigurasi dan video

[Kontrak core](landing-page-api-contract.md), [kontrak target](landing-page-phase6-api-contract.md),
[OpenAPI 3.1](phase6-public-api.openapi.json), `phase6-contracts.ts` tersedia. JSON OpenAPI
memiliki enam path GET target: events/list-detail, senior-residents, buildings,
cms/pages/{slug},cms/photo-tours/asrama. Belum mencakup tiga endpoint core dan belum ada
video. Test yang membandingkan endpoint/mapping bukan full OpenAPI semantic validator atau
bukti backend hidup. Canonical backend+Swagger dan sinkronisasi kontrak adalah P01.

`.env` existing dibaca loader Next.js. SITE_URL untuk metadata/canonical harus origin
valid (production HTTPS, exception loopback). CMS_API_BASE_URL server-only menyertakan
`/api/public/cms`; tidak berisi DB/auth/R2 credential. Presence `.env` diperiksa, nilainya
tidak dicetak/diganti. Jangan menyusun `/cms/events`; endpoint baru ada di `/api/public`.
Dockerfile standalone memakai Node 24, non-root, port 3003 (diperbarui dari 3002 agar tidak bentrok dengan internalSessionPort 3002 RESORA), menghapus env dari hasil
standalone; readiness antarkontainer/bekerja beda server belum dibuktikan.

Tidak ada video model/player, YouTube link normalizer/embed/CSP khusus, uploaded video,
Range 206/416, HLS/DASH atau codec checks pada landing saat ini. Video roadmap memerlukan
kontrak baru dan renderer; bukan kebutuhan renderer event existing. Jangan mengklaim
playback dari poster/iframe presence atau dari capability teoritis provider.

## 7. Verifikasi P00

| Perintah (cwd root landing) | Hasil aktual |
| --- | --- |
| `bun --no-env-file test` | **31 pass, 0 fail, 189 assertions, 7 file**; mock/fixture, bukan integrasi live. |
| `bun run lint` | **PASS**, ESLint exit 0. |
| `bun run typecheck` | **PASS**, Next typegen dan tsc noEmit. |
| `bun run build` | **FAIL**, kompilasi sukses lalu `Could not parse output from TypeScript's --showConfig.` Exit 1. |
| `node node_modules/next/dist/bin/next build` | **FAIL yang sama**; konfirmasi memakai runtime Node seperti Dockerfile. Tidak menyimpulkan akar sebab belum dibuktikan. |

Backend baseline:49 test terpilih pass; architecture pass; lint exit 0 dengan 56 warning/2 info;
API/web typecheck pass; server typecheck gagal AUTH_PROXY_MODE; server build pass.
Hasil web build backend dicatat pada [laporan backend](../../resora-v2/docs/modules/cms/implementation.md#117-verifikasi-aktual-dan-batasnya).
Root pnpm launcher terhalang auto-install/store EROFS; targeted tools memakai dependency
existing, tanpa install ulang. Build/typegen hanya menghasilkan artefak ignored.

Tidak dijalankan: browser/screenshot/UAT, CMS+landing bersamaan, database/migration audit,
DB integration/write test, R2/CDN, upload/private origin/withdrawal, YouTube/playback/seek,
Range/ABR, Docker build, same-VPS/container dan separate-server deployment. Tidak ada
penggantian credential/env/target, seed/account atau infrastruktur baru.

## 8. Handoff, acceptance dan file yang berubah

- [x] Semua delapan kelompok, route/field/source dan API target diinventarisasi.
- [x] Hardcoded content,18 gedung,8 aset story+2 unused serta fixture-only paths dicatat.
- [x] Lima file consumer foto dan semua fixed indices/minimum mismatch diverifikasi.
- [x] Existing wiring vs source kosong vs planned endpoints dibedakan.
- [x] Event editorial/SR+gedung Identity/no duplicate data ditetapkan sebagai target.
- [x] Video/shared media/duplicate draft backend serta keterbatasan test dicatat.
- [x] Kedua canonical implementation docs tersedia dan ditautkan; hanya dokumentasi berubah.

P01 perlu menetapkan kontrak tunggal, semantik tanggal event, role/period/public slug,
metadata/order gedung, persistensi tiga informasi/tur, import idempotent, izin reusable
media, video limits/verification/Range/YouTube, dan pola konfigurasi lintas mount.
Perbaikan source/renderer mengikuti fase implementasi masing-masing. **Berhenti setelah
laporan P00 dan tunggu review PM**; belum menjalankan P01.

Dokumentasi landing yang dibuat/diperbarui pada P00: `docs/implementation.md`, `README.md`,
`docs/architecture.md`, `docs/landing-page-api-contract.md`, `docs/landing-page-phase6-api-contract.md`,
`docs/integration-raihan.md`, `docs/website-publik-khairul.md`. Daftar backend ada di laporan
backend; status akhir diverifikasi dengan git diff/status, tanpa commit.


## 9. Fase 1 — sinkronisasi kontrak API dan desain konsumen (9 Desember 2026)

**Status: PASS untuk sinkronisasi kontrak dan desain P01.** Tidak ada endpoint planned yang dihubungkan ke `source.server.ts` maupun perubahan UI runtime pada fase ini.

### 9.1 Perubahan kontrak pada landing

- `docs/phase6-public-api.openapi.json`: disinkronkan 1:1 dengan canonical OpenAPI 3.1 backend (`resora-v2/packages/api/src/modules/cms/public-api.openapi.json`), kini mencakup seluruh 9 endpoint publik (3 core `operational` + 6 target `planned`) dengan `x-implementation-status`, header `Cache-Control`, dan schema video diskriminatif.
- `src/features/public-content/phase6-contracts.ts`: menambahkan `coreCmsEndpoints`, discriminator `ActivityMediaItemDto` (`IMAGE`, `YOUTUBE_VIDEO`, `UPLOADED_VIDEO`), `coverImage` & `media` pada `EventSummaryDto`/`EventDetailDto`, metadata gedung nullable (`campusCode`, `officialName`, `group`) untuk gedung aktif Identity yang belum dikonfigurasi di CMS, serta dukungan 1–2 section terbit pada `DormitoryPageDto`. Mapper existing tetap tidak menyebarkan field internal.
- `src/features/public-content/phase6-contracts.test.ts`: diperbarui untuk memverifikasi seluruh 9 path OpenAPI, label `operational` vs `planned`, `Cache-Control`, tidak ada `$ref` menggantung, union media kegiatan, dan gedung tanpa metadata CMS.

### 9.2 Desain integrasi konsumen untuk P08

- **URL lintas mount:** `CMS_API_BASE_URL` (akhiran `/api/public/cms`) tetap dipakai untuk konten editorial existing. Untuk endpoint di bawah `/api/public/*` (`/events`, `/buildings`, `/senior-residents`), P08 menggunakan origin publik (env `RESORA_PUBLIC_API_ORIGIN` opsional atau derivasi origin dari `CMS_API_BASE_URL`) sehingga tidak pernah menghasilkan path ganda `/api/public/cms/events`.
- **Kegiatan & video renderer:** Beranda meminta `GET /api/public/events?page=1&pageSize=3`; `/events` memakai paginasi `pageSize=12`. Renderer detail memilih komponen berdasarkan `media[].kind`:
  - `IMAGE`: gambar publik responsif.
  - `YOUTUBE_VIDEO`: privacy-conscious click-to-load ke `https://www.youtube-nocookie.com/embed/{youtubeId}` dengan CSP sempit dan fallback bila video tidak tersedia; tidak pernah merender HTML iframe mentah.
  - `UPLOADED_VIDEO`: elemen native `<video controls playsInline preload="metadata">` untuk `method: "HTTP_RANGE"` (tanpa library HLS/DASH dan tanpa autoplay). `HLS`/`DASH` belum operational.
- **Resolusi mismatch tur foto (`3/2` vs `4/4`):** Minimum kontrak tetap `aerial >= 3` dan `closeUps >= 2`. Pada P08, kelima file consumer foto (`scenes.tsx`, `page.tsx`, `cinematic-sections.tsx`, `components/public-content/ui.tsx`, `site-footer.tsx`) diganti dari indeks tetap menjadi helper resilien (modulo panjang array + fallback aman saat kosong/unpublished/unavailable).
- **Katalog gedung & SR:** Gedung aktif tanpa metadata CMS (`campusCode`/`officialName`/`group` bernilai `null`) tetap tampil di filter SR dan explorer dengan tampilan graceful tanpa fallback diam-diam ke konstanta lokal.

Rincian desain persistensi, Identity, bootstrap idempotent, register batas video (menunggu persetujuan PM), dan Swagger UI backend tersedia di [laporan P01 backend](../../resora-v2/docs/modules/cms/implementation.md#12-fase-1--kontrak-api-dan-desain-teknis-9-desember-2026).


### 9.3 Sinkronisasi kontrak P03 (9 Desember 2026)

- `docs/phase6-public-api.openapi.json` disinkronkan ulang 1:1 dengan canonical OpenAPI 3.1 backend: `/api/public/buildings` dan `/api/public/senior-residents` kini berstatus `x-implementation-status: "operational"`.
- `src/features/public-content/phase6-contracts.test.ts` diperbarui untuk memverifikasi status `operational` kedua endpoint tersebut; `source.server.ts` belum dihubungkan (tetap jadwal P08).


### 9.4 Addendum PM — Prefix tunggal `/api/v1/public/cms/` (9 Desember 2026)

- Seluruh 9 endpoint pada `docs/phase6-public-api.openapi.json` dan `src/features/public-content/phase6-contracts.ts` kini menggunakan prefix `/api/v1/public/cms/` (termasuk `buildings`, `senior-residents`, `events`, `pages`, `photo-tours/asrama`), di mana `v1` adalah versi modul CMS sebagai orkestrator dan backend konten.
- `CMS_API_BASE_URL` di `.env` landing cukup diarahkan ke `https://<host>/api/v1/public/cms` untuk melayani seluruh 9 endpoint tanpa logika lintas-mount tambahan.
- `cms-client.test.ts` dan `phase6-contracts.test.ts` telah diselaraskan dan lulus.


### 9.5 Sinkronisasi kontrak P05 (9 Desember 2026)

- `docs/phase6-public-api.openapi.json` disinkronkan 1:1 dengan canonical OpenAPI 3.1 backend: `/api/v1/public/cms/photo-tours/asrama` kini berstatus `x-implementation-status: "operational"`.
- `src/features/public-content/phase6-contracts.test.ts` diperbarui untuk memverifikasi status `operational` endpoint tur foto. Kompatibilitas HomeScenes (minimum `3/2` vs indeks `4/4`) tetap dijadwalkan untuk hardening consumer di P08.


### 9.6 Sinkronisasi kontrak P04 (9 Desember 2026)

- `docs/phase6-public-api.openapi.json` disinkronkan 1:1 dengan canonical OpenAPI 3.1 backend: `/api/v1/public/cms/pages/{slug}` kini berstatus `x-implementation-status: "operational"`.
- `src/features/public-content/phase6-contracts.test.ts` memverifikasi 7 endpoint `operational` dan 2 endpoint `planned` (`events`, `events/{slug}`).


### 9.7 Sinkronisasi kontrak P06 (9 Desember 2026)

- `docs/phase6-public-api.openapi.json` disinkronkan 1:1 dengan canonical OpenAPI 3.1 backend: `/api/v1/public/cms/events` dan `/api/v1/public/cms/events/{slug}` kini berstatus `x-implementation-status: "operational"` (seluruh 9 endpoint publik kini `operational`; dukungan video pada `media[]` menyusul P07).
- `src/features/public-content/phase6-contracts.test.ts` diperbarui dan seluruh 31 test landing lulus.


### 9.8 Catatan kesiapan player video P07 untuk P08 (9 Desember 2026)

- Backend P07 kini memproduksi item `media[]` bertipe `IMAGE`, `YOUTUBE_VIDEO` (11-char `youtubeId`), dan `UPLOADED_VIDEO` (`playback.method: "HTTP_RANGE"`, `video/mp4`) pada `GET /api/v1/public/cms/events/{slug}`.
- P08 akan merender `YOUTUBE_VIDEO` dengan click-to-load `https://www.youtube-nocookie.com/embed/{youtubeId}` + CSP sempit, dan `UPLOADED_VIDEO` dengan `<video controls playsInline preload="metadata">` (tanpa autoplay, tanpa library HLS/DASH). Verifikasi HTTP Range 206/416 nyata pada hostname publik R2 tetap menjadi gate P09/P10.


## 10. Fase 3 (P08) — Integrasi Penuh Landing Page (9 Desember 2026)

**Status: PASS untuk kode integrasi seluruh 8 kelompok data, renderer video/media, proteksi photo-tour 5 consumer, lint, typecheck, dan 36 unit tests.**
*Belum diverifikasi:* browser/E2E dengan backend & R2 aktif serta `next build` (isu baseline pra-existing `--showConfig` dari P00 masih berlaku); keduanya menjadi fokus P09–P10.

### 10.1 Integrasi sumber data & URL

- `src/features/public-content/cms-client.ts` diperluas melayani seluruh 8 kelompok data di bawah satu `CMS_API_BASE_URL` berakhiran `/api/v1/public/cms` (tanpa path ganda): `news`, `announcements`, `achievements`, `events` (`list`, `listPage`, `find`), `buildings`, `seniorResidents` (allowlist 6 field ketat), `pages` (`asrama`, `senior-resident`), dan `photoTour` (`photo-tours/asrama`).
- `src/features/public-content/source.server.ts` & `src/features/senior-residents/source.server.ts` menghubungkan seluruh repository langsung ke client CMS (`no-store`, `credentials: "omit"`, `redirect: "error"`, timeout 5000 ms). `loadPhotoTour` memakai `React.cache` agar `RootLayout`, `ContentPage`, dan body halaman berbagi 1 request per halaman tanpa fallback ke fixture hardcoded.

### 10.2 Perubahan consumer halaman & media

- **Kegiatan & video:**
  - Beranda (`/`) meminta `events.list({ pageSize: 3 })` terisolasi `safeLoad`; `/events` memakai `events.listPage({ page, pageSize: 12 })` + `Pagination`.
  - `/events/[slug]` merender `ActivityMediaGallery` (`src/components/public-content/activity-media.tsx`): `IMAGE` (`unoptimized`), `YOUTUBE_VIDEO` (privacy-conscious click-to-load `https://www.youtube-nocookie.com/embed/{id}`, tanpa autoplay, tanpa iframe HTML mentah, tautan fallback YouTube), dan `UPLOADED_VIDEO` (`<video controls playsInline preload="metadata">` untuk `HTTP_RANGE`, tanpa library HLS/DASH, fallback error codec/sumber).
  - `next.config.ts` menambahkan header CSP `frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors 'none';`.
- **Gedung & SR:**
  - `/asrama` (`BuildingExplorer`) dan `/senior-resident` memakai live `/buildings` & `/senior-residents`, menampilkan semua gedung aktif (termasuk tanpa SR dan metadata `campusCode`/`officialName`/`group` nullable) tanpa fallback diam-diam ke `site-content/buildings.ts`.
- **Informasi terstruktur:**
  - `/`, `/asrama`, dan `/senior-resident` mengonsumsi `pages.get("asrama")` (`dorm-life`, `sr-organization`) dan `pages.get("senior-resident")` (`sr-roles`), membedakan state kosong/belum terbit dari kegagalan upstream.
- **Tur foto (seluruh 5 consumer):**
  - `src/features/site-content/photo-helpers.ts` (`pickPhoto`, `buildScenePhotos`) menghilangkan seluruh fixed-index crash pada `scenes.tsx`, `page.tsx`, `cinematic-sections.tsx`, `components/public-content/ui.tsx`, dan `site-footer.tsx` (melalui `RootLayout`). Seluruh consumer aman pada minimum `3/2`, grup lebih besar `4/4+`, maupun kondisi kosong/unpublished/unavailable `0/0`.

### 10.3 Verifikasi P08

- `bun --no-env-file test`: **36 pass, 0 fail (305 assertions, 8 file)** termasuk `p08-integration.test.ts`.
- `bun run lint` (ESLint): **PASS**.
- `bun run typecheck` (`next typegen` + `tsc --noEmit`): **PASS**.
- Belum dijalankan: browser/E2E live, R2/HTTP Range 206, dan `next build` (baseline `--showConfig`).

Rekomendasi: **P09 (Phase 4 — Media and Infrastructure Readiness)** dapat dimulai setelah review PM atas P08.


---

## 11. Fase 4 (P09) — Media and Infrastructure Readiness (9 Desember 2026)

**Status: PARTIAL (Konfigurasi env/topologi, CSP narrow untuk YouTube & HTTPS video, Dockerfile standalone port `3003`, integrasi live lokal `localhost:3000`↔`localhost:3003`, lint, typecheck, dan 39 unit tests PASS; playback browser nyata untuk YouTube & video MP4 HTTP Range `206`/`416` serta `next build` baseline `--showConfig` belum diverifikasi).**

### 11.1 Pembaruan konfigurasi & keamanan

- `.env.example`: mendokumentasikan 3 topologi deployment yang didukung tanpa ubah source code — proses lokal terpisah (`http://localhost:3000/api/v1/public/cms`, port `3003`), container terpisah pada server sama via service discovery (`http://resora-server:3000/api/v1/public/cms`, tanpa `localhost` lintas container), dan server terpisah via HTTPS (`https://resora.telkomdormitory.com/api/v1/public/cms`). Tetap bebas kredensial DB/auth/R2.
- `next.config.ts`: memperketat header `Content-Security-Policy` menjadi `frame-src 'self' https://www.youtube-nocookie.com; media-src 'self' https:; object-src 'none'; frame-ancestors 'none';` (mempertahankan `output: "standalone"` dan `poweredByHeader: false`).
- `Dockerfile`: sudah memakai port `3003`, `USER node`, `.env*` deletion pada standalone build, dan `HEALTHCHECK` ke `http://127.0.0.1:3003/healthz`.

### 11.2 Verifikasi P09

- `bun test`: **39 pass, 0 fail (9 file)** termasuk `src/features/public-content/p09-readiness.test.ts` (resolusi URL 3 topologi, penolakan URL berkredensial/query/hash, dan verifikasi CSP `next.config.ts`).
- `tsc --noEmit` & `eslint .`: **PASS**.
- **Live local topology (`http://localhost:3003` ↔ `http://localhost:3000/api/v1/public/cms`):**
  - Header CSP terverifikasi aktif pada `/healthz`, `/`, `/asrama`, `/senior-resident`, `/events`; `X-Powered-By` tidak ada.
  - `/asrama` merender **18/18 gedung live**; `/senior-resident` merender **25/25 SR live** (`SR 14`); `/healthz` `200` (`43ms`).
- **Belum diverifikasi:** Playback/seeking browser nyata (MP4 `HTTP_RANGE` `206`/`416` dan YouTube click-to-load) serta container/HTTPS multi-host live dan `next build` (isu pra-existing `--showConfig`).

Rekomendasi: Lanjut ke **P10 (End-to-End Integration Testing & UAT)** setelah review PM, termasuk verifikasi playback browser nyata dan R2 HTTP `206`/`416`.


---

## 12. Fase 5 (P10) — End-to-End Integration Testing and UAT (9 Desember 2026)

**Status: PARTIAL (Seluruh 39 unit/contract/integration tests, `tsc --noEmit`, `eslint .`, OpenAPI 0-diff, dan live read-only E2E pada `http://localhost:3003` ↔ `http://localhost:3000/api/v1/public/cms` PASS; uji browser playback/seeking nyata, alur publish/unpublish interaktif, `next build` baseline `--showConfig`, dan Human UAT belum dieksekusi).**

### 12.1 Hasil verifikasi P10

- **Automated:** `bun --no-env-file test` (**39 pass, 0 fail**, 326 assertions, 9 file), `tsc --noEmit` (**PASS**), `eslint .` (**PASS**), OpenAPI 3.1 diff vs `resora-v2` (**0 diff**).
- **Live E2E (`localhost:3003` ↔ `localhost:3000/api/v1/public/cms`):**
  - `/asrama` merender **18/18 gedung live** (termasuk 17 gedung tanpa SR).
  - `/senior-resident` dan `/senior-resident?gedung=gedung-a` merender **25/25 SR live** (`SR 14`), 0 orphan `buildingSlug`, 0 PII.
  - `/events/nonexistent-p10-check` & `/berita/nonexistent-p10-check` → `404`; `/healthz`, `/`, `/events`, `/berita`, `/prestasi` → `200` tanpa `__next_error__`.
  - CSP aktif (`frame-src 'self' https://www.youtube-nocookie.com; media-src 'self' https:; object-src 'none'; frame-ancestors 'none';`), `X-Powered-By` absen.

### 12.2 Coverage gaps & status Human UAT

- **Human UAT (BELUM DIEKSEKUSI):** Verifikasi visual desktop & mobile di browser nyata, pemutaran video YouTube click-to-load & seeking MP4 `HTTP_RANGE` (`206`), tampilan live setelah konten `/pages/*`, `/photo-tours/asrama`, `/contents`, dan `/events` diterbitkan dari `localhost:3001/cms`. Checklist lengkap editor & visitor tercatat di `resora-v2/docs/modules/cms/implementation.md#204-checklist-human-uat-status-belum-dieksekusi--wajib-sign-off-manusia`.

Rekomendasi: **Siap lanjut ke P11 Stage A (Release Readiness Review)**; Human UAT dan uji playback/R2 `206` tetap menjadi syarat sebelum persetujuan rilis Stage B.
