import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ContentPage } from "@/components/public-content/ui";
import { ReportForm } from "@/components/site/report-form";
import styles from "@/components/site/site.module.css";
import { buildings } from "@/features/public-content/source.server";
import { reportConfig } from "@/features/reports/config";

export const metadata = { title: "Pengaduan" };

export default async function ReportPage() {
  await connection();
  const config = reportConfig();
  if (!config) notFound();
  // Kontak darurat tetap tampil walau daftar gedung gagal dimuat.
  const list = await buildings.list().catch(() => null);

  return (
    <ContentPage title="Pengaduan" intro="Laporkan isu sosial di asrama.">
      <aside className={styles.reportNotice}>
        <p><strong>Dalam bahaya atau butuh bantuan segera?</strong> {config.emergencyContact}</p>
        <p>
          Laporanmu bisa dibaca semua Senior Resident aktif, terutama SR di gedung yang kamu pilih, dan setiap
          pembukaannya dicatat. Kalau yang kamu laporkan seorang SR, pakai kontak di atas. Identitas, cerita, dan
          foto dihapus 12 bulan setelah laporan ditutup.
        </p>
      </aside>
      {list?.length
        ? <ReportForm buildings={list} formKey={crypto.randomUUID()} />
        : <p role="alert">Form belum bisa dimuat. Muat ulang halaman sebentar lagi.</p>}
    </ContentPage>
  );
}
