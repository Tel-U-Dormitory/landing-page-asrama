# Rencana modul pengaduan di RESORA

**Status: rancangan 26 Desember 2026, belum ada kodenya.** Kontrak: [kontrak-api-pengaduan.md](kontrak-api-pengaduan.md). Pengerjaan di `RESORA-NEW/` mengikuti `AGENTS.md`-nya.

## Tujuan

Penghuni bisa melaporkan perundungan, kekerasan, pelecehan, atau diskriminasi, dan laporannya sampai ke orang yang berwenang, ditindaklanjuti, tanpa bocor.

Modul **baru** `pengaduan`, bukan tambahan di `aspiration`: aspirasi sengaja tidak menyimpan pengirim, sedangkan pengaduan menyimpan identitas.

## Keputusan yang harus dijawab

Fase 1 tidak mulai sebelum 1–5 dijawab.

| No | Pertanyaan | Usulan |
| --- | --- | --- |
| 1 | Siapa membaca laporan? | Izin baru per orang (PIC pengaduan) dan superadmin; SR lain tidak. Kalau terlapor adalah PIC, PIC lain bisa mengeluarkannya dari laporan itu |
| 2 | NIM diverifikasi? | Tidak di versi pertama; tampilkan "belum terverifikasi" di dashboard |
| 3 | Boleh anonim? | Belum; nama dan NIM wajib, kerahasiaan dijelaskan di form |
| 4 | Retensi dan penghapusan? | 12 bulan setelah ditutup, lalu bukti dan identitas dihapus |
| 5 | Kontak darurat apa? | Harus diisi pemilik proyek; tidak boleh dikarang |
| 6 | Video diterima? | Tidak di versi pertama: RESORA belum mengolah video, jadi metadata lokasinya tidak bisa dibuang |
| 7 | Siapa diberi kabar saat laporan masuk, dan target respons? | Notifikasi ke PIC tanpa isi laporan; ditinjau maksimal 1x24 jam |

## Rancangan

- **Tabel:** `reports`, `report_evidence`, `report_upload_intents`, `report_notes`, `report_audits`. Migrasi hanya maju.
- **Status:** `BARU → DITINJAU → DITANGANI → SELESAI`; `DITOLAK` dari mana saja sebelum selesai, wajib bercatatan.
- **Rute publik:** `apps/server/src/public-reports.ts`, memeriksa token, batas laju (pola `public-rate-limit.ts`), dan idempotensi.
- **Bukti:** pakai `reserveUploadTarget` di bucket privat; periksa isi berkas, lalu **encode ulang gambar** untuk membuang EXIF (`validateImageBytes` yang ada tidak melakukannya). Unggahan yang tidak dipakai dihapus. Petugas melihat lewat URL bertanda tangan berumur pendek.
- **Dashboard:** `/pengaduan-masuk` untuk PIC: daftar, detail, ubah status, catatan. HP lebih dulu. Rute `/pengumuman` sudah dipakai, jadi nama rute jangan mirip.
- **Audit:** setiap baca detail dan unduh bukti dicatat, bukan hanya perubahan.

## Tahapan

| Fase | Isi | Selesai bila |
| --- | --- | --- |
| 0 | Keputusan di atas, `docs/modules/pengaduan/prd.md` | Disetujui pemilik proyek |
| 1 | Migrasi, API publik, unggah bukti, tes | Semua baris kriteria A lolos di dev |
| 2 | Izin, dashboard PIC, notifikasi | Kriteria B lolos; pertanyaan what's new dan coach mark dijawab |
| 3 | Sambungkan form situs | Kriteria C lolos di HP dan desktop |
| 4 | Uji coba dengan PIC, migrasi produksi, rilis | Kriteria D lolos |

## Kriteria keberhasilan

| Kode | Kriteria | Cara membuktikan |
| --- | --- | --- |
| A1 | Laporan valid tersimpan dan mendapat kode acak | Tes integrasi |
| A2 | Kirim ganda dengan kunci sama menghasilkan satu laporan | Tes integrasi |
| A3 | Token salah, field salah, berkas palsu, ukuran lebih, dan banjir kiriman ditolak sesuai tabel galat | Tes per baris |
| A4 | Foto tersimpan tanpa EXIF lokasi dan tidak bisa dibuka publik | Unggah foto ber-GPS, periksa hasil dan URL |
| A5 | Isi laporan dan identitas tidak ada di log | Periksa log sesudah tes |
| B1 | Selain PIC dan superadmin ditolak di server | Tes izin per peran |
| B2 | Setiap buka dan ubah tercatat pelakunya | Tes audit |
| B3 | PIC menerima kabar dalam 1 menit, tanpa isi laporan | Uji di HP |
| C1 | Pelapor selesai mengisi di HP 375px tanpa geser samping dan tanpa kehilangan teks saat galat | Uji browser |
| C2 | Kontak darurat dan pemberitahuan privasi tampil, termasuk saat RESORA mati | Matikan RESORA, buka halaman |
| C3 | Data tidak pernah muncul di URL | Periksa riwayat dan log server |
| D1 | 100% laporan uji ditinjau dalam target respons | Uji coba dua minggu |
| D2 | Penghapusan sesuai retensi berjalan | Tes dengan tanggal mundur |
