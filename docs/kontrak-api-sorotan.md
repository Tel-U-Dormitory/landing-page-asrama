# Kontrak API Sorotan

Status: **disetujui pemilik proyek, 1 Januari 2027.** API RESORA (cabang `fitur/sorotan-situs`) dan situs sudah dibangun dan diuji bersama di lokal, keduanya belum dirilis. Kebutuhan sisi editor ada di PRD website asrama repo RESORA (`docs/modules/website-asrama/prd.md`, bagian Sorotan situs).

## Endpoint

```http
GET /api/v1/public/cms/highlights
```

Publik, hanya baca, tanpa autentikasi dan tanpa parameter. Jawaban `200` dikirim dengan `Cache-Control: no-store`, dan isinya langsung objeknya tanpa pembungkus `data`, sama seperti endpoint CMS lain.

## Jawaban sukses (200)

```json
{
  "items": [
    {
      "id": "0b9f5c0e-6f0e-4b57-9a55-2f1f0c1d7a11",
      "source": "MANUAL",
      "platform": "INSTAGRAM",
      "url": "https://www.instagram.com/reel/ABCdef123/",
      "title": "Malam keakraban penghuni baru",
      "thumbnail": { "url": "https://media.example/cms/a1.webp", "alt": "Penghuni berkumpul di halaman asrama" },
      "sortOrder": 1
    }
  ],
  "registration": {
    "title": "Dorm Champion",
    "description": "Pendaftaran dibuka untuk semua penghuni.",
    "poster": { "url": "https://media.example/cms/b2.webp", "alt": "Poster Dorm Champion 2027" },
    "url": "https://forms.example/dorm-champion",
    "closesAt": "2027-01-31T16:59:00.000Z"
  }
}
```

Belum ada isi sama sekali: `{ "items": [], "registration": null }`, tetap `200`.

### `items[]`

Berisi 0 sampai 7 butir. Slot kosong tidak dikirim, jadi `sortOrder` boleh melompat.

| Field | Tipe | Aturan |
| --- | --- | --- |
| `id` | string | Unik, maksimal 100 karakter. Berganti bila postingannya diganti. |
| `source` | `"MANUAL"` | Asal isi. `"AUTO"` dicadangkan untuk Instagram otomatis; situs tidak boleh menolak nilai lain. |
| `platform` | `"INSTAGRAM"` \| `"TIKTOK"` | Sesuai `url`. |
| `url` | string | URL postingan yang sudah dinormalkan, lihat di bawah. Unik dalam satu jawaban. |
| `title` | string | 1–160 karakter. |
| `thumbnail` | objek \| null | `url` HTTPS media publik RESORA; `alt` 0–200 karakter. Editor wajib mengisinya. `null` hanya bila salinan publiknya sedang tidak tersedia; situs memakai latar polos. |
| `sortOrder` | integer | Nomor slot 1–7, unik. Situs mengurutkan dengan field ini. |

Bentuk `url` yang diterima RESORA saat editor menyimpan, sama dengan yang diterima situs:

| Platform | Bentuk |
| --- | --- |
| Instagram | `https://www.instagram.com/p/<kode>/`, `/reel/<kode>/`, `/tv/<kode>/` |
| TikTok | `https://www.tiktok.com/@<akun>/video/<id angka>` |

Ini bentuk yang dikirim API. Editor boleh menempel bentuk lain yang setara (misalnya `/<akun>/p/<kode>` atau `/reels/<kode>`); RESORA membakukannya. Parameter pelacakan dibuang. Tautan pendek (`vt.tiktok.com`, `instagr.am`) ditolak.

### `registration`

`null` bila kartu belum diisi, disembunyikan editor, atau masa tampilnya habis.

| Field | Tipe | Aturan |
| --- | --- | --- |
| `title` | string | 1–120 karakter. |
| `description` | string \| null | Maksimal 300 karakter. |
| `poster` | objek \| null | Bentuk dan arti `null` sama dengan `thumbnail`. Editor wajib mengisinya. |
| `url` | string | Tautan formulir luar, HTTPS, tanpa username/password, maksimal 2048 karakter. |
| `closesAt` | string | Batas pendaftaran, ISO 8601 dengan zona. Wajib. |

**Masa tampil:** kartu hilang 24 jam setelah `closesAt`.

| Waktu | RESORA | Situs |
| --- | --- | --- |
| Sebelum `closesAt` | Mengirim objeknya | Kartu lengkap dengan tombol daftar |
| Sejak `closesAt` sampai kurang dari 24 jam sesudahnya | Tetap mengirim | Kartu tetap tampil dengan keterangan "Pendaftaran sudah ditutup", tanpa tombol daftar |
| 24 jam setelah `closesAt` dan seterusnya | Mengirim `null` | Kartu hilang |

Contoh: batas 31 Januari 2027 pukul 23.59 WIB, kartu hilang 1 Februari 2027 pukul 23.59 WIB. Situs menghitung keadaan ini juga, setiap halaman dimuat. RESORA tidak menutup formulir luar; itu tugas pengelola formulir.

## Jawaban gagal

| Kasus | Jawaban |
| --- | --- |
| Ada parameter query | `400 {"code":"INVALID_QUERY"}` |
| Metode selain GET, HEAD, OPTIONS | `405 {"code":"METHOD_NOT_ALLOWED"}` |
| Database atau penyimpanan gagal dibaca | `503 {"code":"CMS_UNAVAILABLE"}` |

Semuanya `no-store`. Galat, batas waktu, jawaban bukan JSON, atau `404` dari RESORA versi lama: situs menyembunyikan section Sorotan, mencatat galatnya di log server, dan tidak memakai data contoh. Bagian beranda lain tetap tampil.

## Perilaku situs

- Section tampil bila ada postingan atau kartu pendaftaran. Salah satunya cukup.
- Butir yang tidak sah dibuang satu per satu; kartu pendaftaran yang tidak sah dibuang tanpa menghapus postingan.
- Kartu membuka postingan asli di tab baru. Tanpa embed atau skrip Instagram/TikTok; RESORA tidak mengirim HTML.
- Tombol play dibaca dari bentuk `url`: TikTok, `/reel/`, dan `/tv/`. Instagram `/p/` dianggap foto.
- Mulai 5 butir carousel berputar tanpa ujung; kurang dari 5 memakai carousel biasa.

## Nanti: Instagram otomatis

Di luar kontrak ini. Saat dibangun, butirnya memakai `source: "AUTO"` dengan bentuk yang sama, jadi situs tidak perlu berubah. Aturan pengisian slot dan pengambilan datanya dirancang setelah akun Instagram asrama menjadi akun profesional.
