# Konteks landing page asrama

Serah terima antarsesi. **Baca ini dulu, perbarui sebelum selesai.** Tulis kondisi sekarang, bukan riwayat; butir yang beres dihapus. Usahakan muat satu layar.

## Sekarang

Diperbarui: 1 Januari 2027

- Form pengaduan sudah tersambung ke RESORA dan ada di `dev`; menunya tersembunyi sampai dikonfigurasi dan disorot sebagai kartu ajakan di dalam menu.
- reCAPTCHA v2 dan batas per IP pengaduan sudah masuk `dev`; gerbang pertama masuk tetap bawaan mati. Belum diuji dengan kunci asli, HP asli, atau RESORA staging.
- Cabang `feat/aspirasi`, belum di-commit: kotak aspirasi tanpa nama, kartu menu kedua, tombol WhatsApp pengaduan, dan unggah bukti foto/video. Mesin reCAPTCHA dipakai bersama dengan cookie dan jatah terpisah. Foto dikompres seperti CMS; video multipart bisa dilanjutkan dengan metadata privat dinonaktifkan. Rincian: [aspirasi](docs/laporan-aspirasi-2026-12-29.md), [bukti video](docs/laporan-bukti-video-2026-12-29.md).
- Section Sorotan di beranda (cabang `docs/kontrak-sorotan`) membaca API RESORA sesuai [kontraknya](docs/kontrak-api-sorotan.md); data dummy dan `SOROTAN_DUMMY` dihapus. Diuji bersama RESORA lokal dengan data rekaan, HP dan desktop; belum dengan R2 asli atau HP sungguhan. Selama RESORA belum merilis endpointnya, section tersembunyi. Rilis RESORA lebih dulu.
- Foto profil SR (cabang `feat/foto-profil-sr`): kartu SR menampilkan `photoUrl` dari API; tanpa foto tetap inisial. Dicoba di browser dengan RESORA lokal dan penyimpanan tiruan. RESORA versi ini perlu dipasang lebih dulu supaya fotonya muncul.
- Dicoba di komputer ini dengan database sekali pakai dan penyimpanan tiruan: kirim dari situs (375px) sampai terbaca di dashboard SR. Belum dicoba dengan R2 asli, HP asli, atau RESORA produksi.
- `dev` belum siap di-merge ke `main`, lihat [laporan QA](docs/laporan-qa-2026-12-26.md). Temuan selain pengaduan belum dikerjakan.
- Cabang `qa/simulasi-1-tahun-dev` (dokumen dan tes QA) sudah di-commit, belum di-push. `testing/simulasi-1-tahun` belum digabung.

## Langkah berikut

1. Rilis 1: uji situs terhadap RESORA produksi, isi konten, UAT di HP. Tidak menunggu RESORA.
2. Pasang API/migrasi aspirasi RESORA lebih dulu, lalu situs; integrasi API asli dan kunci reCAPTCHA asli masih perlu diuji.
3. Rilis 2: [sisa sebelum rilis](docs/rencana-resora-pengaduan.md#sisa-sebelum-rilis-2), menunggu RESORA 3.0.0.

## Hal terbuka

Tanyakan ke pemilik proyek, jangan dikarang.

- Teks kontak darurat untuk halaman Pengaduan (wajib sebelum rilis 2).
- Percobaan di `testing/simulasi-1-tahun` diambil sebagian atau tidak?
- Sorotan: isi asli (postingan, link pendaftaran Dorm Champion).
- Perlu tidak kalimat privasi tentang reCAPTCHA (data pengunjung ke Google) di halaman Pengaduan? Pemilik proyek sedang menanyakan; jangan ditambah dulu.

## Keputusan yang perlu diingat

- RESORA sumber kebenaran untuk konten, hak, dan audit.
- Commit dan PR tidak mencantumkan AI.
- Keputusan 29 Desember: video diterima sekarang sesuai kontrak pengaduan; keputusan foto saja tidak berlaku lagi.
