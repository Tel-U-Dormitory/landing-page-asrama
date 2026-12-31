# Kontrak API Sorotan (DRAF)

Status: **DRAF, belum disepakati dengan RESORA.** Situs sekarang memakai data dummy (`SOROTAN_DUMMY=true`); tanpa itu section Sorotan tersembunyi. Nama field dan aturan di bawah usulan situs; ubah di sini bila RESORA memutuskan lain.

## Endpoint

```http
GET /api/v1/public/cms/highlights
```

Publik, tanpa autentikasi, mengikuti endpoint CMS lain (prefix `/api/v1/public/cms`). Hanya mengembalikan konten yang sudah diterbitkan.

## Slot

Sorotan punya **7 slot** bernomor 1–7. Urutan tampil di situs mengikuti nomor slot.

- **Selalu 7 slot terisi setelah Instagram tersambung.** Slot kosong hanya boleh selama akun Instagram belum tersambung, atau postingannya belum cukup untuk mengisi semua slot `AUTO`. Slot kosong tidak dikirim, jadi `items` berisi 0–7 butir hanya pada keadaan itu.
- **Default otomatis (`AUTO`).** Slot yang tidak diatur editor diisi RESORA dari postingan terbaru akun Instagram asrama, urut dari yang paling baru ke slot terkecil yang memakai `AUTO`. Thumbnail diunduh dan disimpan di media publik RESORA, bukan hotlink CDN Instagram.
- **Pengambilan Instagram gagal atau token kedaluwarsa: data terakhir tetap dipakai.** Slot `AUTO` terus menampilkan isi dan thumbnail terakhir yang berhasil diambil; tidak ada yang dikosongkan atau dihapus. Jawaban API tetap sukses (200), bukan galat. Isi baru menggantikannya hanya setelah pengambilan berikutnya berhasil dan tersimpan.
- **Editor hanya mengganti, tidak menambah atau mengosongkan.** Jumlah slot tetap 7. Untuk tiap slot editor hanya bisa:
  - mengganti isinya dengan URL postingan pilihan (`MANUAL`), atau
  - mengembalikannya ke otomatis (`AUTO`).

  Tidak ada aksi tambah slot, hapus slot, atau kosongkan slot.
- **Tanpa dobel.** Satu postingan (URL yang sudah dinormalkan) paling banyak muncul di satu slot.
  - Editor menyimpan URL yang sudah dipakai slot `MANUAL` lain: ditolak dengan pesan yang jelas.
  - Postingan yang dipakai slot `MANUAL` dilewati pengisian otomatis; slot `AUTO` mengambil postingan terbaru berikutnya.
  - Postingan otomatis yang kemudian dipilih manual pindah ke slot manual itu, dan slot `AUTO` asalnya diisi ulang.
- **Data lama dihapus setelah yang baru tersimpan.** Saat isi slot berganti (ganti manual, kembali ke otomatis, atau pembaruan otomatis), RESORA menyimpan data dan thumbnail baru lebih dulu. Baru setelah tersimpan, data lama dan file thumbnail lamanya dihapus (kecuali file itu masih dipakai slot lain).
  - Simpan gagal: isi lama tetap tayang, tidak ada yang dihapus.
  - Hapus file lama gagal: dicoba ulang oleh RESORA; tidak memengaruhi jawaban API.

## Jawaban sukses (200)

```json
{
  "data": {
    "items": [
      {
        "id": "01J9Z6V3K2M8Q4R7T1W5X0Y2AB",
        "slot": 1,
        "source": "AUTO",
        "platform": "INSTAGRAM",
        "url": "https://www.instagram.com/reel/ABCdef123/",
        "title": "Malam keakraban penghuni baru",
        "thumbnail": { "url": "https://media.example/sorotan/01J9Z6V3.webp", "alt": "Penghuni berkumpul di halaman asrama" },
        "sortOrder": 1
      },
      {
        "id": "01J9Z6V3K2M8Q4R7T1W5X0Y2CD",
        "slot": 3,
        "source": "MANUAL",
        "platform": "INSTAGRAM",
        "url": "https://www.instagram.com/p/XYZuvw456/",
        "title": "Pemenang Dorm Champion tahun lalu",
        "thumbnail": null,
        "sortOrder": 3
      }
    ],
    "registration": {
      "title": "Dorm Champion",
      "description": "Pendaftaran dibuka untuk semua penghuni.",
      "url": "https://forms.example/dorm-champion",
      "closesAt": "2027-01-31T23:59:00+07:00"
    }
  }
}
```

Contoh di atas dipersingkat menjadi 2 butir. Setelah Instagram tersambung dan postingannya cukup, jawaban berisi 7 butir (slot 1–7).

### `items[]`

| Field | Tipe | Aturan |
| --- | --- | --- |
| `id` | string | Wajib, unik, maksimal 100 karakter. Berganti bila isi slot berganti. |
| `slot` | integer | Wajib, 1–7, unik dalam satu jawaban. |
| `source` | `"AUTO"` \| `"MANUAL"` | Wajib. `AUTO` diisi dari Instagram, `MANUAL` dipilih editor. |
| `platform` | `"INSTAGRAM"` \| `"TIKTOK"` | Wajib. `AUTO` selalu `INSTAGRAM`. |
| `url` | string | Wajib, URL postingan asli HTTPS. Instagram: `instagram.com/p/<kode>/`, `/reel/<kode>/`, atau `/tv/<kode>/`. TikTok: `tiktok.com/@<akun>/video/<id angka>`. Tautan pendek (`vt.tiktok.com`, `instagr.am`) **tidak** diterima; RESORA menolaknya saat editor menyimpan. |
| `title` | string | Wajib, 1–160 karakter. `AUTO`: dari caption, dipotong 160 karakter. |
| `thumbnail` | objek \| null | `url` HTTPS di media publik RESORA, `alt` maksimal 300 karakter. `null` boleh; kartu memakai latar merah polos. |
| `sortOrder` | integer | Wajib, sama dengan `slot`. Dipertahankan karena situs sekarang mengurutkan dengan field ini. |

- RESORA mengirim paling banyak 7 butir. Situs tetap memotong ke 7.
- Urutan jawaban tidak penting; situs mengurutkan dengan `sortOrder`.
- `slot` dan `source` belum dibaca situs; situs mengabaikan field yang tidak dikenalnya.

### `registration`

Objek bila pendaftaran aktif, `null` bila tidak aktif (ditutup atau belum dibuka).

| Field | Tipe | Aturan |
| --- | --- | --- |
| `title` | string | Wajib, 1–120 karakter. Contoh: `Dorm Champion`. |
| `description` | string \| null | Opsional, maksimal 300 karakter. |
| `url` | string | Wajib, link form pendaftaran eksternal HTTPS, tanpa username/password. |
| `closesAt` | string \| null | Opsional. Batas pendaftaran, ISO 8601 **dengan zona** (`Z` atau `+07:00`), contoh `2027-01-31T23:59:00+07:00`. Kosong atau `null`: tanpa batas. |

Perilaku situs:

- Kartu tampil bila objeknya ada, `title` dan `url` sah, dan `closesAt` (bila ada) belum lewat. Kartu tampil **walaupun** `items` kosong.
- `closesAt` ditampilkan sebagai "Daftar sampai 31 Januari 2027, pukul 23.59 WIB" (selalu WIB). Setelah lewat, kartu disembunyikan. Situs memeriksanya setiap halaman dimuat; RESORA sebaiknya juga berhenti mengirim objek ini setelah batasnya.
- `closesAt` yang tidak bisa dibaca (format salah atau tanpa zona) membuat kartu disembunyikan, supaya pendaftaran yang mungkin sudah tutup tidak tetap tampil.
- Tombol "Daftar `title`" (contoh: "Daftar Dorm Champion") membuka `url` di tab baru, dengan keterangan "Form eksternal, terbuka di tab baru."
- Kartu pendaftaran yang tidak sah dibuang tanpa menghapus postingan.

## Jawaban kosong (200)

Semua slot kosong dan pendaftaran tidak aktif. Section Sorotan disembunyikan; ini satu-satunya keadaan sukses yang menyembunyikannya. Slot kosong semua hanya terjadi bila Instagram belum tersambung (atau belum ada postingan) dan tidak ada slot `MANUAL`.

```json
{
  "data": {
    "items": [],
    "registration": null
  }
}
```

Semua slot kosong tetapi pendaftaran aktif: section tampil dengan judul "Sorotan" dan kartu pendaftaran saja, tanpa carousel, tombol geser, dan titik penanda.

```json
{
  "data": {
    "items": [],
    "registration": {
      "title": "Dorm Champion",
      "description": null,
      "url": "https://forms.example/dorm-champion",
      "closesAt": null
    }
  }
}
```

## Jawaban gagal

Mengikuti format galat CMS lain ([kontrak CMS](landing-page-api-contract.md#7-cache-media-dan-error)):

```http
HTTP/1.1 503 Service Unavailable
Content-Type: application/json
Cache-Control: no-store

{ "code": "CMS_UNAVAILABLE" }
```

Galat, batas waktu, jawaban bukan JSON, atau endpoint belum ada (404): situs menyembunyikan section Sorotan seperti kosong, tanpa pesan galat dan tanpa data contoh. Bagian beranda lain tetap tampil.

## Perilaku situs

- Butir yang tidak sah (platform lain, URL bukan postingan resmi, field wajib kosong) dibuang satu per satu; butir lain tetap tampil.
- Kartu menautkan ke `url` asli (tab baru); situs tidak memuat embed atau skrip Instagram/TikTok. RESORA tidak mengirim kode embed atau HTML.
- Tombol play ditampilkan untuk video, dibaca dari bentuk `url`: TikTok, Instagram `/reel/` dan `/tv/`. Instagram `/p/` dianggap foto (carousel IG berisi video tetap tanpa tombol play; bila perlu, RESORA bisa menambah field `mediaType`).
- Mulai 5 butir carousel berputar tanpa ujung; kurang dari 5 memakai carousel biasa.

## Belum diputuskan

- Cara RESORA mengambil postingan Instagram untuk slot `AUTO` (API resmi dan token akun), dan seberapa sering diperbarui.
- Slot `MANUAL` boleh berisi TikTok, atau Instagram saja? Situs sudah mendukung keduanya.
- Judul slot `AUTO` bila caption kosong.
- Siapa yang mengisi di RESORA (peran editor) dan apakah kartu pendaftaran perlu jadwal mulai tayang (batas berakhir sudah ada: `closesAt`).
- Apakah thumbnail slot `MANUAL` wajib diunggah ke RESORA, atau boleh kosong.
