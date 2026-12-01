import { ContentPage, ListFeedback } from "@/components/public-content/ui";

export const metadata = { title: "Prestasi" };

export default function AchievementsPage() {
  return (
    <ContentPage title="Prestasi" cover="achievements" intro="Publikasi prestasi mahasiswa Asrama Telkom University.">
      <ListFeedback message="Belum ada publikasi prestasi yang tersedia." />
    </ContentPage>
  );
}
