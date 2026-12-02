# Kontrak API Frontend untuk Integrasi CMS Backend

Dokumen ini mendefinisikan kontrak integrasi antara **Frontend Website Publik Asrama** (`landing-page-asrama`) dan **CMS Backend** (serta catatan batas integrasi ke sumber data terkait). Kontrak ini diturunkan langsung dari model domain dan perilaku rendering yang ada di `src/features/` dan `src/app/`.

---

## 1. Gambaran Arsitektur Integrasi

```text
Browser ──(SSR HTML)──▶ Next.js App Router (Server, force-dynamic)
                              │
                              ▼
                        source.server.ts (Composition Root)
                              │  - Validasi payload & allowlist field
                              │  - Server-only auth (jika diperlukan)
                              ▼
                        CMS Backend API (HTTPS) + Public Media CDN/R2
```

Prinsip integrasi yang sudah diterapkan di frontend:

1. **Server-to-Server Only**: Semua panggilan ke CMS Backend dilakukan di server Next.js melalui `src/features/public-content/source.server.ts` dan `src/features/senior-residents/source.server.ts` (`import "server-only"`). Client/browser tidak pernah memanggil endpoint CMS secara langsung.
2. **Dynamic Rendering & No Prefetch**: Route publik memakai `export const dynamic = "force-dynamic"` dan tautan detail memakai `prefetch={false}` agar pencabutan atau perubahan status konten di CMS langsung tercermin pada request berikutnya.
3. **Allowlist Mapping & Fail-Safe**: Adapter di frontend hanya memetakan field publik yang diizinkan ke tipe domain (`PublicNews`, `PublicAnnouncement`, `PublicEvent`, `PublicSeniorResident`, `PublicBuilding`). Jika status bukan publik/terbit atau payload tidak valid, adapter wajib menolak item tersebut (atau gagal secara aman).
4. **Error vs Empty State**:
   - List kosong (`200 OK` dengan array kosong `[]`) → frontend menampilkan pesan kosong (contoh: *"Belum ada berita yang diterbitkan."*).
   - Kegagalan upstream (`5xx`, timeout, network error, JSON tidak valid) → pada route `/berita` dan `/events` dilempar ke `error.tsx`; pada beranda (`/`) ditangani oleh `safeLoad` sehingga bagian yang gagal tidak menjatuhkan seluruh halaman.
   - Konten tidak ditemukan / ditarik / masih draft (`404 Not Found`) → pada halaman detail (`/berita/[slug]`, `/events/[slug]`) frontend memanggil `notFound()` (HTTP 404).

---

## 2. Konvensi Umum API

### 2.1 Base URL & Autentikasi (Server-Side)

Konfigurasi environment server Next.js (usulan):

```env
CMS_API_BASE_URL=https://cms.example.com
CMS_API_TOKEN=<opsional-server-token-jika-endpoint-terproteksi>
```

- Jika endpoint bersifat publik read-only tanpa token, cukup pastikan rate-limit aman untuk SSR server Next.js.
- Jika endpoint memakai autentikasi server-to-server, frontend mengirim header:
  - `Authorization: Bearer <CMS_API_TOKEN>` (atau header API key sesuai kesepakatan).
- Header permintaan standar dari frontend:
  - `Accept: application/json`

### 2.2 Format Data & Standar Field

| Aspek | Ketentuan Frontend |
| --- | --- |
| **Encoding** | JSON (`application/json; charset=utf-8`) |
| **Slug** | String unik, stabil, URL-safe (`[a-z0-9-]+`), tidak berubah setelah publish agar tautan berbagi tetap valid. |
| **Tanggal & Waktu** | ISO 8601 (`YYYY-MM-DD` atau `YYYY-MM-DDTHH:mm:ssZ` / `+07:00`). Frontend mem-parse via `new Date(value)` dan memformat dengan locale `id-ID`, `timeZone: "Asia/Jakarta"`. |
| **Urutan Default** | List diurutkan dari terbaru ke terlama (`publishedAt DESC` untuk berita & pengumuman; `startsAt DESC` atau sesuai jadwal agenda untuk events). |
| **HTTP Cache** | Disarankan `Cache-Control: no-store` atau revalidasi singkat untuk response API CMS agar konten yang ditarik (`Unpublished`) langsung hilang dari halaman publik. |

### 2.3 Format Envelope Response (Rekomendasi)

**List Endpoint (`200 OK`)**:

```json
{
  "data": [ ... ],
  "meta": {
    "total": 12,
    "limit": 20,
    "offset": 0
  }
}
```

**Detail Endpoint (`200 OK`)**:

```json
{
  "data": { ... }
}
```

**Error Response (`4xx` / `5xx`)**:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Konten tidak ditemukan atau tidak tersedia untuk publik."
  }
}
```

> **Catatan**: Jika CMS mengembalikan payload langsung tanpa wrapper `data` (atau pagination berbasis `page`/`cursor`), adapter di `source.server.ts` dapat menyesuaikan selama struktur item dan semantik status HTTP tetap konsisten.

---

## 3. Kontrak Media & Gambar (`PublicImage`)

Digunakan pada `PublicNews.thumbnail` dan `PublicNews.gallery` (lihat `src/features/news/model.ts` dan `src/components/public-content/ui.tsx`).

### Skema JSON `PublicImage`

```json
{
  "url": "https://cdn.telkomdormitory.com/media/news/2026/orientasi-cover.jpg",
  "alt": "Suasana pembukaan orientasi penghuni baru di aula asrama",
  "width": 1600,
  "height": 900
}
```

| Field | Tipe | Wajib | Keterangan |
| --- | --- | --- | --- |
| `url` | `string` | Ya | URL publik HTTPS yang siap diakses browser (mis. public R2 / CDN URL). **Dilarang** mengirim object key mentah, path internal server, atau signed URL privat yang menyimpan credential. |
| `alt` | `string` | Ya | Teks alternatif aksesibilitas gambar. Boleh string kosong `""` hanya jika murni dekoratif, namun untuk berita/dokumentasi wajib deskriptif. |
| `width` | `number` | Ya | Lebar asli gambar dalam piksel (bilangan bulat positif). Dibutuhkan komponen `<Image>` Next.js (`unoptimized`). |
| `height` | `number` | Ya | Tinggi asli gambar dalam piksel (bilangan bulat positif). |

**Aturan Pencabutan Media**: Jika berita atau media dicabut di CMS, URL media tersebut sebaiknya tidak lagi direferensikan di API (dan idealnya diblokir/dihapus di R2 sesuai kebijakan retensi CMS).

---

## 4. Kontrak Endpoint per Domain

### 4.1 Berita & Dokumentasi (`PublicNews`)

**Sumber model**: `src/features/news/model.ts`
**Route frontend**:
- `/` — menampilkan maksimal 1 berita unggulan (prioritas yang memiliki `thumbnail`) + maksimal 3 berita lainnya.
- `/berita` — daftar seluruh berita berstatus `Published`.
- `/berita/[slug]` — halaman detail berita beserta galeri dokumentasi kegiatan.

#### A. `GET /api/public/news`
Mengambil daftar berita yang sudah `Published`.

- **Query Parameters (opsional)**:
  - `limit`: `number` (mis. default `20`, max `100`)
  - `offset` / `page`: `number`
- **Response `200 OK`**:

```json
{
  "data": [
    {
      "slug": "orientasi-penghuni-baru-berlangsung-lancar",
      "title": "Orientasi Penghuni Baru Berlangsung Lancar",
      "summary": "Penghuni baru mengikuti pengenalan lingkungan, tata tertib, dan fasilitas asrama.",
      "body": "Rangkaian orientasi penghuni baru berlangsung selama dua hari.\n\nPenghuni mengenal lingkungan asrama, fasilitas yang tersedia, serta Senior Resident yang mendampingi di setiap gedung.",
      "publishedAt": "2026-11-20T09:00:00+07:00",
      "thumbnail": {
        "url": "https://cdn.telkomdormitory.com/media/news/orientasi-thumb.jpg",
        "alt": "Foto bersama peserta orientasi penghuni baru",
        "width": 1200,
        "height": 800
      },
      "gallery": [
        {
          "url": "https://cdn.telkomdormitory.com/media/news/orientasi-1.jpg",
          "alt": "Sesi pengenalan fasilitas asrama",
          "width": 1600,
          "height": 1066
        }
      ]
    }
  ]
}
```

#### B. `GET /api/public/news/:slug`
Mengambil detail satu berita berdasarkan `slug`.

- **Response `200 OK`**: Objek tunggal `PublicNews` di dalam `data` (dengan field yang sama).
- **Response `404 Not Found`**: Jika `slug` tidak ada, atau statusnya `Draft` / `Unpublished` / `Archived`.

#### Spesifikasi Field `PublicNews`

| Field | Tipe | Wajib di List | Wajib di Detail | Keterangan |
| --- | --- | --- | --- | --- |
| `slug` | `string` | Ya | Ya | Identifier URL unik dan stabil. |
| `title` | `string` | Ya | Ya | Judul berita. |
| `summary` | `string` | Disarankan | Opsional | Ringkasan untuk kartu daftar dan konten unggulan di beranda. |
| `body` | `string` | Opsional* | Ya | Isi artikel. **Penting**: saat ini komponen detail merender `body` sebagai teks biasa di dalam `<p>` (`white-space: pre-line` / paragraf dipisah `\n\n`). Jika CMS menyimpan HTML atau Markdown, harus disepakati apakah CMS mengirim plain text atau frontend perlu menambahkan renderer/sanitizer. |
| `publishedAt` | `string` | Disarankan | Disarankan | Tanggal/waktu publikasi ISO 8601. |
| `thumbnail` | `PublicImage \| null` | Opsional | Opsional | Gambar sampul. Jika `null`/tidak ada, frontend menampilkan slot kosong (`ImageSlot`). |
| `gallery` | `PublicImage[]` | Tidak perlu | Opsional | Daftar foto dokumentasi kegiatan pada halaman detail `/berita/[slug]`. |

> *Catatan: Antarmuka `NewsRepository` (`src/features/news/model.ts`) saat ini menggunakan tipe `PublicNews` yang sama untuk `list()` dan `find()`, di mana `body: string` wajib ada secara tipe TypeScript. Jika CMS tidak ingin mengirim `body` lengkap pada endpoint list, adapter frontend dapat mengisi `""` saat memetakan list atau memisahkan tipe list/detail.*

---

### 4.2 Pengumuman (`PublicAnnouncement`)

**Sumber model**: `src/features/announcements/model.ts`
**Route frontend**:
- `/` — menampilkan maksimal 3 pengumuman terbaru.
- `/berita?kategori=pengumuman` — daftar seluruh pengumuman berstatus `Published` (`/pengumuman` me-redirect ke sini).
- Tidak ada halaman detail `/pengumuman/[slug]`.

#### `GET /api/public/announcements`
Mengambil daftar pengumuman yang sudah `Published`.

- **Query Parameters (opsional)**:
  - `limit`: `number`
  - `offset` / `page`: `number`
- **Response `200 OK`**:

```json
{
  "data": [
    {
      "id": "ann-2026-11-26-makrab",
      "title": "Pendaftaran Malam Keakraban Dibuka",
      "summary": "Penghuni yang ingin ikut dapat mendaftar melalui Senior Resident di gedung masing-masing.",
      "publishedAt": "2026-11-26T08:00:00+07:00"
    }
  ]
}
```

#### Spesifikasi Field `PublicAnnouncement`

| Field | Tipe | Wajib | Keterangan |
| --- | --- | --- | --- |
| `id` | `string` | Disarankan | Identifier unik di CMS untuk key stabil (opsional pada tipe FE saat ini, tidak ditampilkan ke UI). |
| `title` | `string` | Ya | Judul pengumuman. |
| `summary` | `string` | Ya | Isi ringkas pengumuman yang ditampilkan langsung di kartu daftar. |
| `publishedAt` | `string` | Disarankan | Tanggal/waktu terbit ISO 8601. |

**Aturan visibilitas**: Hanya item dengan status `Published` yang boleh dikembalikan. Item `Draft` atau `Unpublished` tidak boleh muncul.

---

### 4.3 Kegiatan / Events (`PublicEvent`)

**Sumber model**: `src/features/events/model.ts`
**Route frontend**:
- `/` — menampilkan maksimal 3 kegiatan terbaru.
- `/events` — daftar kegiatan publik.
- `/events/[slug]` — halaman detail kegiatan.

> **Catatan Sumber Sistem**: Berdasarkan `docs/integration-raihan.md`, sumber utama Events direncanakan dari sistem **Events RESORA** (yang kontrak aslinya masih menunggu verifikasi akses/dokumentasi). Namun jika CMS Backend berperan sebagai agregator atau penyedia Events publik, kontrak di bawah adalah bentuk yang dibutuhkan frontend.

#### A. `GET /api/public/events`
Mengambil daftar kegiatan yang layak tampil untuk publik.

#### B. `GET /api/public/events/:slug`
Mengambil detail satu kegiatan publik berdasarkan `slug`. Mengembalikan `404 Not Found` jika tidak ada, belum dipublikasikan, atau merupakan kegiatan internal.

- **Response `200 OK`** (Detail / item di List):

```json
{
  "data": {
    "slug": "malam-keakraban-penghuni",
    "title": "Malam Keakraban Penghuni Asrama",
    "summary": "Malam kebersamaan penghuni asrama putra dan putri bersama Senior Resident.",
    "description": "Acara untuk mempererat hubungan antar penghuni asrama.\n\nPenghuni dari seluruh gedung diundang hadir. Susunan acara dan informasi teknis diumumkan melalui kanal resmi asrama.",
    "startsAt": "2026-12-06T19:00:00+07:00"
  }
}
```

#### Spesifikasi Field `PublicEvent`

| Field | Tipe | Wajib | Keterangan |
| --- | --- | --- | --- |
| `slug` | `string` | Ya | Identifier URL unik dan stabil. |
| `title` | `string` | Ya | Nama kegiatan. |
| `summary` | `string` | Opsional | Ringkasan untuk kartu kegiatan di `/` dan `/events`. |
| `description` | `string` | Opsional | Deskripsi lengkap untuk halaman detail `/events/[slug]`. |
| `startsAt` | `string` | Opsional | Tanggal/waktu mulai kegiatan (ISO 8601). |

**Aturan Privasi & Filter Wajib**:
- Kegiatan internal (mis. rapat internal SR) **wajib difilter** di backend sebelum dikirim ke endpoint publik.
- Data peserta, panitia, kontak pribadi, atau metadata operasional internal **dilarang** masuk dalam payload endpoint publik.

---

### 4.4 Senior Resident & Gedung (`PublicBuilding`, `PublicSeniorResident`)

**Sumber model**: `src/features/senior-residents/model.ts`, `src/features/senior-residents/mapper.ts`, `src/features/site-content/buildings.ts`
**Route frontend**:
- `/senior-resident` dan `/senior-resident?gedung=<buildingSlug>#profil`
- `/asrama` (memanggil `seniorResidents.list()` untuk menentukan gedung mana saja yang punya profil SR aktif).

> **Catatan Status**: Sesuai `docs/website-publik-khairul.md`, integrasi sumber Senior Resident masih menunggu keputusan **RSA-29** (sumber profil, periode penugasan, dan field publik). Kontrak di bawah mencerminkan tipe dan aturan allowlist yang sudah siap di frontend (`mapper.ts`).

#### A. `GET /api/public/buildings`
Daftar gedung asrama yang aktif memiliki struktur/penugasan publik. (Referensi kode kanonik di `src/features/site-content/buildings.ts`: `gedung-a` s.d. `gedung-f` dan `gedung-1` s.d. `gedung-12`).

```json
{
  "data": [
    { "slug": "gedung-1", "name": "Gedung 1" },
    { "slug": "gedung-2", "name": "Gedung 2" }
  ]
}
```

#### B. `GET /api/public/senior-residents`
Mengambil daftar Senior Resident dengan **penugasan aktif pada tanggal berjalan**.

- **Query Parameters (opsional)**:
  - `building`: `string` (filter berdasarkan `buildingSlug`, mis. `gedung-1`).
- **Response `200 OK`**:

```json
{
  "data": [
    {
      "slug": "sr-dinda-anggraini",
      "name": "Dinda Anggraini",
      "role": "Senior Resident",
      "buildingSlug": "gedung-1",
      "buildingName": "Gedung 1",
      "periodLabel": "2026/2027"
    }
  ]
}
```

#### Spesifikasi Field `PublicSeniorResident`

| Field | Tipe | Wajib | Keterangan |
| --- | --- | --- | --- |
| `slug` | `string` | Ya | Identifier unik profil SR. |
| `name` | `string` | Ya | Nama publik Senior Resident. |
| `role` | `string` | Ya | Peran/jabatan (mis. `"Senior Resident"`). |
| `buildingSlug` | `string` | Ya | Harus cocok dengan salah satu `slug` pada `buildings`. |
| `buildingName` | `string` | Ya | Nama gedung (mis. `"Gedung 1"`). |
| `periodLabel` | `string` | Ya | Label periode aktif (mis. `"2026/2027"`). |

**Aturan Privasi & Kelayakan Wajib**:
- **Allowlist ketat**: Field sensitif seperti `nim`, `phone`, `email`, alamat, atau data pribadi lain **tidak boleh** dipublikasikan ke endpoint publik.
- **Filter Periode Aktif**: Hanya penugasan yang sedang berjalan (`assignmentStart <= today <= assignmentEnd`, inklusif hari terakhir periode di `Asia/Jakarta`) yang boleh tampil. Penugasan kadaluarsa atau gedung tidak dikenal wajib dikecualikan.

---

### 4.5 Prestasi (`Achievements`) — *[Draft / Usulan Menunggu Model FE]*

**Route frontend**: `/prestasi` (`src/app/(public-content)/prestasi/page.tsx`)
**Status saat ini**: Halaman masih berupa placeholder menunggu sumber **Prestasi CMS** (`docs/website-publik-khairul.md`). Belum ada tipe domain TypeScript di `src/features/`.

Jika CMS Backend akan menyediakan modul Prestasi, berikut **usulan kontrak awal** agar konsisten dengan modul `PublicNews`:

- `GET /api/public/achievements`
- `GET /api/public/achievements/:slug` *(opsional jika akan ada halaman detail)*

```json
{
  "data": [
    {
      "slug": "juara-1-hackathon-nasional-2026",
      "title": "Juara 1 Hackathon Nasional 2026",
      "summary": "Tim penghuni Asrama Telkom University meraih juara pertama kategori Smart Living.",
      "recipientName": "Tim Penghuni Gedung 3",
      "category": "Nasional",
      "achievedAt": "2026-10-15",
      "publishedAt": "2026-10-20T10:00:00+07:00",
      "thumbnail": {
        "url": "https://cdn.telkomdormitory.com/media/achievements/hackathon.jpg",
        "alt": "Penyerahan penghargaan juara 1",
        "width": 1200,
        "height": 800
      }
    }
  ]
}
```

> **Perhatian Privasi**: Sebelum mempublikasikan `recipientName` (nama individu mahasiswa), perlu konfirmasi persetujuan publikasi data pribadi dari PM/pengelola asrama (tetap dilarang mengekspos NIM/kontak).

---

## 5. Ringkasan Matriks Integrasi

| Domain | Endpoint CMS Backend | Model Domain Frontend | Halaman Konsumen | Status Frontend |
| --- | --- | --- | --- | --- |
| **Berita & Dokumentasi** | `GET /api/public/news`<br>`GET /api/public/news/:slug` | `PublicNews`, `PublicImage` | `/`, `/berita`, `/berita/[slug]` | Siap disambung di `source.server.ts` |
| **Pengumuman** | `GET /api/public/announcements` | `PublicAnnouncement` | `/`, `/berita?kategori=pengumuman` | Siap disambung di `source.server.ts` |
| **Kegiatan / Events** | `GET /api/public/events`<br>`GET /api/public/events/:slug` | `PublicEvent` | `/`, `/events`, `/events/[slug]` | Siap disambung (menunggu kontrak RESORA / CMS) |
| **Senior Resident** | `GET /api/public/buildings`<br>`GET /api/public/senior-residents` | `PublicBuilding`, `PublicSeniorResident` | `/senior-resident`, `/asrama` | Siap disambung (menunggu keputusan RSA-29) |
| **Prestasi** | `GET /api/public/achievements` *(usulan)* | *Belum dibuat* | `/prestasi` | Placeholder UI |

---

## 6. Poin Keputusan yang Perlu Disepakati Bersama Tim Backend

Sebelum menulis adapter produksi di `src/features/public-content/source.server.ts`, frontend dan backend CMS perlu menyepakati hal-hal berikut:

1. **Base URL & Autentikasi**: Apakah endpoint `/api/public/*` terbuka (rate-limited) atau memakai Bearer token / API key server-to-server?
2. **Format Konten `body` (Berita) & `description` (Events)**: Apakah CMS mengirimkan plain text (dipisah `\n\n`), Markdown, atau HTML ter-sanitasi? Saat ini frontend merender sebagai plain text di dalam elemen `<p>`.
3. **Pagination & Limit Beranda**: Apakah CMS mendukung parameter `?limit=3` (atau `?page=1&limit=4`) agar halaman `/` tidak mengambil seluruh arsip berita/pengumuman/event sekaligus?
4. **Metadata Gambar (`PublicImage`)**: Memastikan CMS menyimpan dan mengembalikan `width`, `height`, dan `alt` untuk setiap gambar yang diunggah ke R2/CDN publik.
5. **Sumber Events & Senior Resident**: Konfirmasi apakah Events dan profil Senior Resident akan disalurkan melalui API CMS yang sama atau langsung dari API RESORA terpisah.
6. **Sinkronisasi Penarikan Konten & Cache**: Memastikan ketika status konten diubah dari `Published` menjadi `Unpublished`/`Draft` di CMS, endpoint list langsung mengecualikan item tersebut dan endpoint detail mengembalikan HTTP `404` tanpa stale cache.
