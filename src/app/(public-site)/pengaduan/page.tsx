import { ContentPage } from "@/components/public-content/ui";
import { ReportForm } from "@/components/site/report-form";

export const metadata = { title: "Pengaduan" };

export default function ReportPage() {
  return (
    <ContentPage title="Pengaduan" intro="Laporkan isu sosial di asrama. Form ini segera hadir.">
      <ReportForm />
    </ContentPage>
  );
}
