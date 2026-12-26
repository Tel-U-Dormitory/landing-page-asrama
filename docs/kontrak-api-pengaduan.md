# Kontrak API pengaduan isu sosial

**Status: sudah diterapkan di cabang masing-masing repo (27 Desember 2026), belum dirilis.** Situs: `src/features/reports/`. RESORA: modul `pengaduan` di cabang `fitur/pengaduan`. Menggantikan draf bagian 9 di kontrak CMS. Rencana rilis: [rencana-resora-pengaduan.md](rencana-resora-pengaduan.md).

## Alur

```text
1. Browser → server landing → RESORA  POST /api/v1/public/reports/uploads   (bila ada bukti)
2. Browser → penyimpanan privat       PUT ke URL sementara
3. Browser → server landing → RESORA  POST /api/v1/public/reports
```

Berubah dari draf: bukti tidak dikirim `multipart` lewat server landing (bisa sampai 250 MB per laporan), melainkan langsung ke penyimpanan privat, sama seperti unggahan CMS.

## Antara server landing dan RESORA

| Header | Isi |
| --- | --- |
| `X-Reports-Token` | Rahasia bersama. Variabel `REPORTS_SHARED_SECRET`, hanya di server, tidak pernah ke browser |
| `X-Reporter-IP` | IP pengunjung: entri terakhir `X-Forwarded-For` dari proxy di depan situs. Dipakai **hanya** untuk batas laju. Tanpa ini semua pelapor terhitung satu IP |
| `Idempotency-Key` | UUID per isian form, supaya klik ganda atau kirim ulang tidak membuat dua laporan |

Tanpa token yang benar: `401`. Tidak ada CORS dan tidak ada endpoint baca. Semua jawaban `Cache-Control: no-store`.

## `POST /api/v1/public/reports/uploads`

```json
{ "files": [{ "contentType": "image/jpeg", "size": 482113 }] }
```

`200`:

```json
{ "uploads": [{ "uploadId": "uuid", "url": "https://…", "method": "PUT",
  "headers": { "content-type": "image/jpeg", "if-none-match": "*" }, "expiresInSeconds": 300 }] }
```

Paling banyak 5 berkas JPEG, PNG, atau WebP, masing-masing 10 MB. Video belum diterima.

## `POST /api/v1/public/reports`

| Field | Wajib | Aturan |
| --- | --- | --- |
| `name` | ya | 1–120 karakter |
| `studentId` | ya | angka, 8–15 digit |
| `buildingSlug` | ya | gedung aktif, dari `GET /api/v1/public/cms/buildings` |
| `category` | ya | `BULLYING`, `VIOLENCE`, `SEXUAL_HARASSMENT`, `DISCRIMINATION` |
| `description` | ya | 20–5000 karakter |
| `uploadIds` | tidak | hasil langkah 1, maksimal 5 |
| `consent` | ya | `true`, pelapor menyetujui pemberitahuan privasi |

`201`: `{ "referenceCode": "PGD-7K2M9Q" }`, acak dan tidak berurutan. Respons tidak mengulang isi laporan.

## Galat

| Status | `code` | Yang dilihat pelapor |
| --- | --- | --- |
| 400 | `INVALID_REPORT` + `fields` | Tandai isian yang salah, teks tidak hilang |
| 401 | `UNAUTHORIZED` | Pesan "belum bisa dikirim" (salah konfigurasi) |
| 409 | `IDEMPOTENCY_CONFLICT` | Muat ulang lalu kirim lagi |
| 410 | `UPLOAD_EXPIRED` | Pilih ulang berkasnya |
| 413 | `EVIDENCE_TOO_LARGE` | Sebutkan batas ukuran |
| 415 | `EVIDENCE_TYPE_UNSUPPORTED` | Sebutkan format yang diterima |
| 429 | `RATE_LIMITED` + `Retry-After` | Coba lagi nanti, tampilkan kontak darurat |
| 503 | `REPORTS_UNAVAILABLE` | Tampilkan kontak darurat |

## Kewajiban sisi situs

- Form memakai `method="post"` atau pengiriman lewat server, supaya data tidak pernah masuk URL.
- Isi laporan tidak disimpan di `localStorage`, log, atau analitik.
- Kontak darurat dan pemberitahuan privasi tampil di halaman, juga saat form gagal.
- Daftar gedung dibaca dari API, bukan konstanta.
- Bucket privat RESORA mengizinkan CORS `PUT` dari alamat situs (header `content-type`, `if-none-match`).
