import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ContentPage } from "@/components/public-content/ui";
import { AspirationForm } from "@/components/site/aspiration-form";
import { FormIcon } from "@/components/site/form-icon";
import styles from "@/components/site/site.module.css";
import { aspirationEnabled } from "@/features/aspirations/config";
import { reportCaptcha } from "@/features/human/config";
import { buildings } from "@/features/public-content/source.server";
import { reportConfig } from "@/features/reports/config";

export const metadata = { title: "Kotak aspirasi" };
export default async function AspirationPage() {
  await connection();
  if (!aspirationEnabled()) notFound();
  const captcha = reportCaptcha();
  const list = await buildings.list().catch(() => null);
  return <ContentPage title="Kotak aspirasi" intro="Saran, kritik, apresiasi, atau keluhan untuk asrama.">
    <aside className={styles.reportNotice} aria-label="Tentang aspirasi">
      <ul className={`${styles.reportFacts} ${styles.aspirationFacts}`}>
        <li><FormIcon name="shield" /><span><strong>Aspirasi dikirim tanpa nama.</strong> Kamu tidak perlu mengisi nama atau NIM.</span></li>
        <li><FormIcon name="eye" /><span>Hindari menulis nama, NIM, atau identitas lain di dalam isinya juga, ya.</span></li>
        {reportConfig() && <li><FormIcon name="message" /><span>Untuk isu sosial yang perlu ditangani, <Link href="/pengaduan" prefetch={false}>pakai form pengaduan</Link>.</span></li>}
      </ul>
    </aside>
    {captcha.mode === "blocked" ? <p role="alert">Form aspirasi sedang tidak bisa dipakai. Coba lagi nanti.</p>
      : list ? <AspirationForm buildings={list} initialFormKey={crypto.randomUUID()} siteKey={captcha.mode === "on" ? captcha.keys.siteKey : null} />
      : <p role="alert">Form aspirasi belum bisa dimuat. Muat ulang halaman sebentar lagi.</p>}
  </ContentPage>;
}
