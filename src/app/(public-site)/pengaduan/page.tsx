import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ContentPage } from "@/components/public-content/ui";
import { ReportForm } from "@/components/site/report-form";
import { EmergencyContact } from "@/components/site/emergency-contact";
import { FormIcon } from "@/components/site/form-icon";
import styles from "@/components/site/site.module.css";
import { buildings } from "@/features/public-content/source.server";
import { reportCaptcha } from "@/features/human/config";
import { reportConfig } from "@/features/reports/config";

export const metadata = { title: "Pengaduan" };

export default async function ReportPage() {
  await connection();
  const config = reportConfig();
  if (!config) notFound();
  // Di web online tanpa kunci reCAPTCHA yang sah, form tidak ditampilkan; kontak darurat tetap ada.
  const captcha = reportCaptcha();
  // Kontak darurat tetap tampil walau daftar gedung gagal dimuat.
  const list = await buildings.list().catch(() => null);

  return (
    <ContentPage title="Pengaduan" intro="Laporkan isu sosial di asrama.">
      <aside className={styles.reportNotice} aria-label="Bantuan dan informasi laporan">
        <div className={styles.emergencyBlock}>
          <h2>Dalam bahaya atau butuh bantuan segera?</h2>
          <EmergencyContact contact={config.emergencyContact} />
        </div>
        <ul className={styles.reportFacts}>
          <li><FormIcon name="users" /><span>Laporanmu bisa dibaca semua Senior Resident aktif, terutama SR di gedung yang kamu pilih.</span></li>
          <li><FormIcon name="eye" /><span>Setiap pembukaan laporan dicatat.</span></li>
          <li><FormIcon name="shield" /><span>Kalau yang kamu laporkan seorang SR, pakai kontak WhatsApp di atas.</span></li>
          <li><FormIcon name="calendar" /><span>Identitas, cerita, foto, dan video dihapus 12 bulan setelah laporan ditutup.</span></li>
        </ul>
      </aside>
      {captcha.mode === "blocked"
        ? <p role="alert">Form pengaduan sedang tidak bisa dipakai. Hubungi kontak di atas.</p>
        : list?.length
          ? <ReportForm buildings={list} formKey={crypto.randomUUID()} emergencyContact={config.emergencyContact}
              siteKey={captcha.mode === "on" ? captcha.keys.siteKey : null} />
          : <p role="alert">Form belum bisa dimuat. Muat ulang halaman sebentar lagi.</p>}
    </ContentPage>
  );
}
