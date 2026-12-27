# Konteks landing page asrama

Serah terima antarsesi. **Baca ini dulu, perbarui sebelum selesai.** Tulis kondisi sekarang, bukan riwayat; butir yang beres dihapus. Usahakan muat satu layar.

## Sekarang

Diperbarui: 28 Desember 2026

- Form pengaduan sudah tersambung ke RESORA dan ada di `dev`; menunya tersembunyi sampai dikonfigurasi dan disorot sebagai kartu ajakan di dalam menu.
- Cabang `feat/recaptcha-pengaduan` (belum di-commit): gerbang reCAPTCHA v2 saat pertama masuk web (bawaan mati) dan reCAPTCHA plus batas per IP di form pengaduan. Diuji dengan RESORA tiruan lokal; belum dengan kunci reCAPTCHA asli, HP asli, atau RESORA staging.
- Pasangannya di RESORA: cabang `fitur/pengaduan`, folder `../RESORA-pengaduan` (belum di-commit).
- Dicoba di komputer ini dengan database sekali pakai dan penyimpanan tiruan: kirim dari situs (375px) sampai terbaca di dashboard SR. Belum dicoba dengan R2 asli, HP asli, atau RESORA produksi.
- `dev` belum siap di-merge ke `main`, lihat [laporan QA](docs/laporan-qa-2026-12-26.md). Temuan selain pengaduan belum dikerjakan.
- Cabang `qa/simulasi-1-tahun-dev` (dokumen dan tes QA) sudah di-commit, belum di-push. `testing/simulasi-1-tahun` belum digabung.

## Langkah berikut

1. Rilis 1: uji situs terhadap RESORA produksi, isi konten, UAT di HP. Tidak menunggu RESORA.
2. Rilis 2: [sisa sebelum rilis](docs/rencana-resora-pengaduan.md#sisa-sebelum-rilis-2), menunggu RESORA 3.0.0.

## Hal terbuka

Tanyakan ke pemilik proyek, jangan dikarang.

- Teks kontak darurat untuk halaman Pengaduan (wajib sebelum rilis 2).
- Percobaan di `testing/simulasi-1-tahun` diambil sebagian atau tidak?
- Perlu tidak kalimat privasi tentang reCAPTCHA (data pengunjung ke Google) di halaman Pengaduan? Pemilik proyek sedang menanyakan; jangan ditambah dulu.

## Keputusan yang perlu diingat

- RESORA sumber kebenaran untuk konten, hak, dan audit.
- Commit dan PR tidak mencantumkan AI.
