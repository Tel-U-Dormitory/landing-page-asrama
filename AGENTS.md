# Aturan mengerjakan landing page asrama

Berlaku untuk semua AI agent dan sesi, dan berguna juga untuk orang.

## WAJIB, tanpa kecuali

1. **Baca dulu, baru kerja.** Setiap mulai sesi, melanjutkan sesi lama, atau setelah percakapan diringkas: buka berkas ini dan [CONTEXT.md](CONTEXT.md) **dari disk**, lalu cek cabang dan `git status`.
2. **Dokumen ikut berubah di pekerjaan yang sama.** Belum selesai bila [dokumennya](#dokumen-yang-selalu-hidup) masih menggambarkan keadaan lama.
3. **Jangan mengarang keputusan.** Yang tercatat di "Hal terbuka" ditanyakan ke pemilik proyek.
4. **Commit, push, dan deploy hanya bila diminta**, tanpa mencantumkan AI (tanpa `Co-Authored-By` atau "Generated with").
5. **Pindah cabang dengan pohon bersih.** Commit dulu; `git stash` biasa tidak membawa berkas baru.

## Dokumen yang selalu hidup

| Bila ini terjadi | Perbarui |
| --- | --- |
| Rute, sumber data, konfigurasi, perintah, atau status berubah | [docs/implementasi.md](docs/implementasi.md) |
| Kontrak dengan RESORA berubah | [Kontrak CMS](docs/landing-page-api-contract.md) atau [kontrak pengaduan](docs/kontrak-api-pengaduan.md) |
| Ada pekerjaan selesai, langkah bergeser, hal terbuka baru atau terjawab | [CONTEXT.md](CONTEXT.md), termasuk tanggal "Diperbarui" |
| Aturan kerja berubah | Berkas ini |

Satu fakta ditulis di satu tempat. Bila dokumen dan kode berbeda, percaya kode, lalu betulkan dokumennya.

## Kode

- Perubahan sekecil mungkin yang menyelesaikan masalahnya. Kode yang diganti dihapus di perubahan yang sama.
- Backend milik RESORA. Situs ini tidak punya database dan tidak meneruskan cookie editor.
- Jangan ada fallback diam-diam ke data contoh bila sumber gagal; tampilkan keadaan galat.
- Tidak boleh dipangkas: validasi, penanganan galat, aksesibilitas, dan tes.
- Perubahan di `RESORA-NEW/` mengikuti `RESORA-NEW/AGENTS.md`.

## Keamanan dan data

- Jangan membuka, mencetak, atau meng-commit `.env`. Data uji harus rekaan.
- Isi pengaduan dan identitas pelapor tidak masuk log, URL, atau analitik.

## Sebelum bilang selesai

1. `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`.
2. Perubahan layar dilihat di browser, lebar HP (375) dan desktop (1366).
3. Laporkan apa yang berubah, apa yang diperiksa, dan apa yang **belum**.
