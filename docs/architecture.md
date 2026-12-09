# Arsitektur

Baseline audit P00, 9 Desember 2026. [Implementasi dan handoff](implementation.md).

```text
Next.js server routes → repository publik → CMS HTTP client → REST RESORA v2
                     → source kosong untuk kegiatan/SR (belum dihubungkan)
                     → konstanta informasi/gedung/foto (belum dipindahkan)
Browser → UI, interaksi, animasi, URL media publik
```

Berita/dokumentasi/pengumuman/prestasi sudah wired melalui server-only composition root,
validasi runtime dan explicit mapping. Konten no-store, fetch tanpa cookie/credential,
redirect error,timeout 5 detik; error upstream dibedakan dari404 dan hasil kosong. Beranda
mengisolasi kegagalan tiga sumber. Tidak ada DB/backend baru atau import package RESORA.

Target roadmap: kegiatan editorial milik CMS, bukan adapter Events operasional. Gedung,
SR aktif roster periode berjalan dan penugasan milik Identity, disediakan RESORA melalui
public interface antarmodul dan REST allowlist. Tidak ada persetujuan profil per individu.
Tiga section informasi dan seluruh foto tur/hero/cover/footer/HomeScenes akan memakai
CMS; navigasi/CTA/layout/style tetap frontend. API target dan video belum implemented.

Fixture hanya dipakai test, tidak dipilih source runtime. `phase6-contracts.ts` berisi
DTO/mapping target; belum adapter HTTP/validator runtime untuk seluruh domain baru.
Public client tidak meneruskan credential editor/DB/R2. Metadata SITE_URL dan origin CMS
berasal dari .env existing. Kontrak, source dan test lengkap di implementasi canonical.
