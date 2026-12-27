import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ContentPage } from "@/components/public-content/ui";
import { HumanCheck } from "@/components/site/human-check";
import { gateConfig } from "@/features/human/config";
import { safeNext } from "@/features/human/guard";

export const metadata = { title: "Verifikasi", robots: { index: false, follow: false } };

export default async function VerifyPage({ searchParams }: PageProps<"/verifikasi">) {
  await connection();
  const params = await searchParams;
  const next = safeNext(params.next);
  const keys = gateConfig();
  // Gerbang mati: tidak ada yang perlu diverifikasi.
  if (!keys) redirect(next);

  return (
    <ContentPage title="Verifikasi" intro="Satu langkah kecil sebelum masuk.">
      <HumanCheck siteKey={keys.siteKey} next={next} failed={params.gagal === "1"} />
    </ContentPage>
  );
}
