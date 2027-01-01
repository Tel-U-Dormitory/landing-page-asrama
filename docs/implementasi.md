# Implementasi landing page asrama

Diperbarui: 1 Januari 2027. Keadaan kode sekarang; riwayat ada di git.

## Susunan

```text
Browser → Next.js (server) → RESORA /api/v1/public/cms → DB
                          └→ URL media publik HTTPS
```

| Rute | Sumber |
| --- | --- |
| `/` | berita, kegiatan, pengumuman, halaman `asrama`, tur foto, Sorotan |
| `/berita`, `/berita/[slug]` | artikel; `?kategori=pengumuman` hanya daftar, tanpa detail |
| `/events`, `/events/[slug]` | kegiatan beserta foto dan video |
| `/prestasi` | prestasi, tanpa detail |
| `/asrama`, `/senior-resident` | gedung, SR, halaman terstruktur |
| `/pengaduan` | form laporan ke RESORA; 404 dan tidak ada di menu selama belum dikonfigurasi. Bila aktif, menu menyorotnya sebagai kartu "Ada isu sosial di asrama? Laporkan di sini", bukan butir menu biasa |
| `/aspirasi` | kotak aspirasi tanpa nama ke RESORA; aktif hanya bila `REPORTS_SHARED_SECRET` terisi, termasuk menu dan sitemap. Tidak memerlukan kontak darurat |
| `/pengumuman`, `/profil-sr` | pengalihan |
| `/healthz` | hanya tanda hidup, tidak memeriksa RESORA |
| `/verifikasi`, `POST /verifikasi/kirim` | gerbang reCAPTCHA v2; hanya aktif bila `RECAPTCHA_GATE_ENABLED=true`, selain itu dialihkan ke tujuan |

- Akses CMS: `src/features/public-content/cms-client.ts` (validasi jawaban, tanpa cache, batas 5 detik), dipasok `source.server.ts`.
- Beranda mengisolasi sumber yang gagal; halaman daftar memakai `error.tsx` dengan tombol coba lagi.
- Sorotan (`src/features/highlights/`, `components/site/highlights.tsx`): sampai 7 postingan Instagram/TikTok dan satu kartu pendaftaran Dorm Champion, di atas Berita. Dibaca dari `/highlights` lewat `loadHighlights` di `source.server.ts`; bila API gagal atau belum ada, section disembunyikan dan galatnya dicatat di log server. Mulai 5 konten carousel berputar tanpa ujung lewat tombol, geser, trackpad, dan hover, tanpa putar otomatis: kartu disusun 5 set, yang asli di set tengah, dan setelah gerak berhenti posisi dipindah diam-diam ke set tengah (salinan `aria-hidden` dan `tabindex=-1`, tetap bisa diklik). Kurang dari 5: carousel biasa dengan ujung. Di bawahnya titik penanda per konten (yang aktif lebih panjang dan merah, ikut berubah saat digeser; klik untuk loncat lewat salinan terdekat; tombol 24px dengan label "Sorotan n dari 7"). Carousel cekung tanpa library (scroll-snap, tombol kiri/kanan; putaran, skala, dan geser tiap kartu dihitung dari posisi gulir supaya jarak terlihat sama). Desktop dengan mouse: kartu yang di-hover terangkat (naik 12px, skala 1.03, bayangan lewat opacity, 250 ms; area hover tetap), lalu setelah 250 ms kartu samping digeser ke tengah dalam 600 ms (animasi sendiri dengan cubic-bezier(0.22, 1, 0.36, 1), scroll-snap dimatikan selama animasi); selama bergeser hover lain diabaikan, sesudahnya terkunci sampai mouse bergerak. Roda, trackpad, atau sentuhan menghentikan animasi. Perangkat sentuh: cekungan dan perspektif lebih kuat, kartu 70vw. Kurangi gerakan mematikan miring dan geser-hover. Klik kartu membuka postingan asli di tab baru; tidak ada embed. URL postingan divalidasi (host resmi, bentuk postingan); tombol play untuk TikTok, Reel, dan IGTV. Kartu pendaftaran tampil walau postingan kosong, bila link HTTPS dan `closesAt` sah, dengan posternya; batas ditulis "Daftar sampai … WIB", tombol "Daftar <judul>" ke form eksternal di tab baru. Sejak `closesAt` kartu bertuliskan "Pendaftaran sudah ditutup" tanpa tombol, lalu hilang 24 jam kemudian. Section disembunyikan hanya bila postingan dan pendaftaran dua-duanya tidak ada. Kontrak: [Sorotan](kontrak-api-sorotan.md).
- Konfigurasi: `CMS_API_BASE_URL` dan `SITE_URL` (lihat `.env.example`). Port 3003.
- Pengaduan aktif bila `REPORTS_SHARED_SECRET` dan `REPORTS_EMERGENCY_CONTACT` terisi (`src/features/reports/config.ts`). Alamat endpointnya diturunkan dari `CMS_API_BASE_URL` (`/cms` menjadi `/reports`).
- Kontak pengaduan: `src/features/reports/whatsapp.ts` menormalkan nomor HP Indonesia (08, 62, +62, spasi/strip) untuk tombol WhatsApp. Kontak yang tidak jelas sebagai nomor HP tetap teks biasa. Nomor asli tetap terbaca; tombol juga ada pada galat form. Bukti foto JPEG/PNG/WebP serta video MP4/MOV mengikuti [kontrak pengaduan](kontrak-api-pengaduan.md).
- Gerbang verifikasi (`src/proxy.ts`, `src/features/human/`): bawaan mati. Bila menyala, pengunjung tanpa cookie `tud_human` yang sah diarahkan ke `/verifikasi?next=<path>`. Token diperiksa ke `siteverify` Google di server, lalu cookie bertanda tangan HMAC (httpOnly, SameSite=Lax, Secure di produksi, 24 jam) dipasang. `next` hanya boleh path di situs ini. Tidak diperiksa: berkas statis, `robots.txt`, `sitemap.xml`, ikon, `/healthz`, serta crawler dan pengambil pratinjau link (dikenali dari User-Agent). Kunci kosong atau kunci uji Google di web online (`NODE_ENV=production` dan `SITE_URL` bukan localhost) mematikan gerbang dengan peringatan di log. Jawaban gerbang `Cache-Control: private, no-store`; CSP `frame-src` mengizinkan `www.google.com` dan `www.recaptcha.net`.
- reCAPTCHA di form pengaduan (`src/features/reports/human.ts`): kunci sama dengan gerbang, tidak bergantung pada `RECAPTCHA_GATE_ENABLED`. Token ditukar sekali lewat server action `verifyReportHuman` dengan cookie `tud_report` (HMAC, 10 menit, terikat `formKey` isian itu, dihapus setelah laporan tersimpan); `startUploads` dan `sendReport` memeriksa cookie tersebut atau sesi unggah yang sah untuk form yang sama. Di web online kunci kosong atau tidak sah membuat form tidak tampil dan kiriman ditolak; di lokal tanpa kunci form berjalan tanpa verifikasi. Batas per IP per 10 menit di memori proses: `REPORT_VERIFY_LIMIT` (bawaan 30) dan `REPORT_SUBMIT_LIMIT` (bawaan 15), hilang saat restart dan tidak dibagi antar-instance; RESORA tetap membatasi sendiri. Kena batas: pesan berisi waktu tunggu dan kontak darurat, isian tidak hilang.
- Bukti pengaduan: `evidence.ts` menyiapkan foto satu per satu di browser (WebP, sisi 2048px, kualitas 0,85, orientasi EXIF diterapkan). Batas masukan foto 25 MB seperti CMS; jika encoder gagal atau hasil lebih besar, gunakan asli selama hasil akhirnya maksimal 10 MB. Bitmap/canvas dilepas setelah pemrosesan.
- `video-metadata.ts` membaca header ISO BMFF lewat potongan Blob. Kotak `udta`, `meta`, lokasi/perangkat langsung di `moov` dan `trak` serta turunannya dinonaktifkan menjadi `free` dan seluruh payload-nya dinolkan (`0x00`) dengan ukuran sama. Offset data tetap. `mvhd` diperiksa untuk durasi maksimal 300 detik; struktur tidak terbaca ditolak. Tidak memerlukan faststart atau pratinjau `blob:`, sehingga CSP tidak diperluas.
- `evidence-upload.ts`: foto SINGLE, video MULTIPART. Saat kirim, semua berkas tanpa sesi disiapkan berurutan lalu diminta dalam satu panggilan batch `/uploads`. Video diiris per `partSize` dengan tiga pekerja, maksimum tiga percobaan per bagian. Galat mempertahankan sesi/isian; Lanjutkan unggahan meminta `/uploads/parts`, mengirim hanya bagian tersisa, lalu `/uploads/complete`. Progres 100% baru setelah pemeriksaan selesai. Hapus/Ganti tersedia saat tidak sedang mengirim. State berkas/sesi hanya di memori tab; tidak dilanjutkan sesudah halaman dimuat ulang.
- `upload-session.ts`: setelah verifikasi dan pembuatan sesi unggah berhasil, cookie `tud_report_upload` berscope `report-upload:<formKey>` berlaku maksimum satu jam. Tidak diperpanjang oleh parts/complete atau start berikutnya; cookie manusia biasa tetap 10 menit. Actions start, parts, complete, dan kirim memeriksa cookie yang sesuai; parts/complete tidak memakan jatah kirim. Sesudah laporan sukses kedua cookie laporan dihapus. Cookie aspirasi tidak diterima.
- Aspirasi (`src/features/aspirations/`): server action memanggil `/api/v1/public/aspirations` dengan token server, IP terakhir dari `X-Forwarded-For`, dan `Idempotency-Key` UUID per isian. Hanya `category`, `buildingSlug` (null untuk seluruh asrama), dan `body` 10 sampai 2000 karakter setelah trim. Daftar gedung dari CMS; gagal mengambil daftar menampilkan galat tanpa data contoh. Isian tetap saat gagal; sukses dipindah fokus, kiriman berikutnya memakai UUID baru.
- Mesin verifikasi form bersama: `src/features/human/form.ts`. Aspirasi menggunakan kunci reCAPTCHA dan angka batas `REPORT_VERIFY_LIMIT`/`REPORT_SUBMIT_LIMIT` yang sama, tetapi instance pembatas sendiri. Cookie `tud_aspiration` berscope `aspiration:<formKey>` dan `tud_report` berscope `report:<formKey>`, sehingga tidak saling berlaku atau menghabiskan jatah. Atribut dan masa berlaku tetap sama; cookie aspirasi dihapus hanya sesudah sukses. Kondisi lokal/online sama dengan pengaduan.
- Isi dan identitas kiriman tidak disimpan di browser, URL, atau log aplikasi. `next.config.ts` mematikan `logging.serverFunctions`, sebab Next versi ini secara bawaan dapat mencetak argumen server action saat pengembangan. Kegagalan memuat skrip reCAPTCHA menampilkan galat yang bisa ditindaklanjuti.
- Menu menampilkan kartu pengaduan merah utama dan aspirasi berbingkai, bertumpuk di HP dan berdampingan di desktop; lembar bisa digulir pada layar pendek. Teks navigasi tetap terlihat saat opsi kurangi gerakan aktif.
- Penempatan: `Dockerfile` standalone, Node 24. CI: lint, typecheck, test, build.

## Kontrak

- [CMS inti](landing-page-api-contract.md), [Fase 6](landing-page-phase6-api-contract.md), [OpenAPI](phase6-public-api.openapi.json). Semua endpoint berprefix `/api/v1/public/cms`.
- [Aspirasi](kontrak-api-aspirasi.md): RESORA harus dipasang lebih dahulu sebelum situs karena rahasia bersama langsung mengaktifkan rute ini.
- [Sorotan](kontrak-api-sorotan.md): selesai di kedua sisi, belum dirilis.
- [Pengaduan](kontrak-api-pengaduan.md) (`/api/v1/public/reports`) dan [rencana rilisnya](rencana-resora-pengaduan.md).

## Menguji

- `bun test`: kontrak, adapter, dan simulasi volume 1 tahun (`src/features/public-content/simulasi-1-tahun.test.ts`, data rekaan di memori).
- Simulasi tampilan: alat lokal `testing/` (tidak ikut git), `bun run build` lalu `bun testing/start.mjs`, buka `http://localhost:3010`.

- Pemeriksaan aspirasi dan tampilan 29 Desember: [laporan verifikasi](laporan-aspirasi-2026-12-29.md).

- Verifikasi perubahan bukti terbaru: [laporan foto dan video](laporan-bukti-video-2026-12-29.md).
