# Rencana modul pengaduan di RESORA

**Status 27 Desember 2026: modul sudah dibuat di cabang `fitur/pengaduan`, belum dirilis.** Rincian teknisnya di `docs/modules/pengaduan/` repo RESORA. Kontrak: [kontrak-api-pengaduan.md](kontrak-api-pengaduan.md). Pengerjaan di `RESORA-NEW/` mengikuti `AGENTS.md`-nya.

## Tujuan

Penghuni bisa melaporkan perundungan, kekerasan, pelecehan, atau diskriminasi, dan laporannya sampai ke orang yang berwenang, ditindaklanjuti, tanpa bocor.

Modul **baru** `pengaduan`, bukan tambahan di `aspiration`: aspirasi sengaja tidak menyimpan pengirim, sedangkan pengaduan menyimpan identitas.

## Keputusan

Dijawab pemilik proyek, 26 Desember 2026:

- **Basis:** dibangun dari `dev` (3.0.0).
- **Pembaca:** semua SR aktif dan superadmin (diubah 27 Desember 2026, sebelumnya PIC). Gedung sendiri tampil lebih dulu, semua gedung tetap terbaca. Akibatnya SR yang dilaporkan juga bisa membaca; halaman situs memberi tahu pelapor dan menyarankan kontak darurat.
- **Isian:** nama dan NIM wajib, bukti foto saja. Video menyusul.
- **Kontak darurat:** diisi sebelum rilis lewat konfigurasi; rilis ditahan sampai terisi.

Usulan yang dipakai selama belum diubah: NIM tidak diverifikasi (ditandai begitu di dashboard), retensi 12 bulan setelah ditutup, SR gedung meninjau maksimal 1x24 jam.

## Urutan rilis

| Rilis | Isi | Menunggu |
| --- | --- | --- |
| 1 | Situs dengan konten CMS; menu Pengaduan disembunyikan | Uji terhadap RESORA produksi, konten diisi, UAT di HP |
| 2 | Pengaduan | RESORA 3.0.0 dirilis |

Rilis 1 tidak butuh rilis RESORA: `origin/main` sudah memasang endpoint CMS publik dan OpenAPI-nya sama dengan salinan di repo ini (diperiksa dari kode, belum dijalankan).

## Sisa sebelum rilis 2

1. Isi kontak darurat (`REPORTS_EMERGENCY_CONTACT`) dan rahasia bersama (`REPORTS_SHARED_SECRET`) di kedua aplikasi.
2. Terapkan migrasi `20261226184722_pengaduan` ke database dev, lalu produksi.
3. Izinkan CORS `PUT` dari alamat situs di bucket privat.
4. Putuskan kartu pembaruan dan coach mark, serta notifikasi laporan baru.
5. Coba oleh SR gedung dengan data rekaan, di HP asli.

## Kriteria keberhasilan

| Kode | Kriteria | Cara membuktikan |
| --- | --- | --- |
| A1 | Laporan valid tersimpan dan mendapat kode acak | Tes integrasi |
| A2 | Kirim ganda dengan kunci sama menghasilkan satu laporan | Tes integrasi |
| A3 | Token salah, field salah, berkas palsu, ukuran lebih, dan banjir kiriman ditolak sesuai tabel galat | Tes per baris |
| A4 | Foto tersimpan tanpa EXIF lokasi dan tidak bisa dibuka publik | Unggah foto ber-GPS, periksa hasil dan URL |
| A5 | Isi laporan dan identitas tidak ada di log | Periksa log sesudah tes |
| B1 | Selain SR aktif dan superadmin ditolak di server | Tes izin per peran |
| B2 | Setiap buka dan ubah tercatat pelakunya | Tes audit |
| B3 | Kabar laporan baru tanpa isi (belum dibuat) | Uji di HP |
| C1 | Pelapor selesai mengisi di HP 375px tanpa geser samping dan tanpa kehilangan teks saat galat | Uji browser |
| C2 | Kontak darurat dan pemberitahuan privasi tampil, termasuk saat RESORA mati | Matikan RESORA, buka halaman |
| C3 | Data tidak pernah muncul di URL | Periksa riwayat dan log server |
| D1 | 100% laporan uji ditinjau dalam target respons | Uji coba dua minggu |
| D2 | Penghapusan sesuai retensi berjalan | Tes dengan tanggal mundur |
