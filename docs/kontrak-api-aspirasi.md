# Kontrak API kotak aspirasi

**Status: sisi situs sudah diterapkan dan diuji dengan RESORA tiruan (29 Desember 2026), belum dirilis atau diuji dengan API RESORA asli.** Situs: cabang `feat/aspirasi`, belum di-commit; hasil di [laporan verifikasi](laporan-aspirasi-2026-12-29.md). RESORA: modul `aspiration` di cabang `fitur/aspirasi-mahasiswa`.

Aspirasi berisi saran, kritik, apresiasi, atau keluhan, dan **tanpa nama**. Isu sosial yang perlu ditangani lewat identitas pelapor memakai [pengaduan](kontrak-api-pengaduan.md).

## Alur

```text
Browser → server landing (server action) → RESORA  POST /api/v1/public/aspirations
```

Alamat diturunkan dari `CMS_API_BASE_URL` (`/cms` menjadi `/aspirations`). Browser tidak pernah memanggil RESORA langsung.

## Header

| Header | Isi |
| --- | --- |
| `X-Reports-Token` | Rahasia bersama yang sama dengan pengaduan (`REPORTS_SHARED_SECRET`). Hanya di server |
| `X-Reporter-IP` | IP pengunjung, entri terakhir `X-Forwarded-For`. Dipakai **hanya** untuk batas laju, tidak pernah disimpan bersama aspirasi |
| `Idempotency-Key` | UUID acak per isian form, supaya klik ganda atau kirim ulang tidak membuat dua aspirasi |

Tanpa CORS dan tanpa endpoint baca. Semua jawaban `Cache-Control: no-store`.

## `POST /api/v1/public/aspirations`

| Field | Wajib | Aturan |
| --- | --- | --- |
| `category` | ya | `SARAN`, `KRITIK`, `APRESIASI`, `KELUHAN` |
| `buildingSlug` | ya | slug gedung aktif dari `GET /api/v1/public/cms/buildings`, atau `null` untuk seluruh asrama |
| `body` | ya | 10 sampai 2000 karakter setelah dirapikan |

Field lain ditolak, termasuk nama, NIM, dan asal pengirim.

`201`: `{ "received": true }`. Kode dan ID sengaja tidak dikembalikan, sama seperti di aplikasi RESORA.

## Asal aspirasi

RESORA yang menetapkan, bukan pengirim: lewat endpoint ini selalu `MAHASISWA`, lewat aplikasi RESORA selalu `SR`. Pengelola melihat dan menyaringnya di menu Aspirasi.

## Galat

| Status | `code` | Yang dilihat pengirim |
| --- | --- | --- |
| 400 | `INVALID_ASPIRATION` + `fields` | Tandai isian yang salah, teks tidak hilang |
| 401 | `UNAUTHORIZED` | Pesan "belum bisa dikirim" (salah konfigurasi) |
| 405 | `METHOD_NOT_ALLOWED` | Tidak terjadi dari form |
| 409 | `IDEMPOTENCY_CONFLICT` | Kunci sama, isi berbeda: muat ulang lalu kirim lagi |
| 429 | `RATE_LIMITED` + `Retry-After` | Coba lagi nanti |
| 503 | `ASPIRATIONS_UNAVAILABLE` | Coba lagi nanti |

Kunci sama dan isi sama: `201` lagi, tanpa baris baru.

## Kewajiban

- Isi aspirasi dan IP tidak masuk log, URL, `localStorage`, atau analitik di kedua sisi.
- RESORA dipasang (migrasi dan API) **sebelum** situs, karena situs menampilkan kotak aspirasi begitu `REPORTS_SHARED_SECRET` terisi.
