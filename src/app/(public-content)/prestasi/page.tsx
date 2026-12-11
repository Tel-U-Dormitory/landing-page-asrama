import { redirect } from "next/navigation";
import { ContentDate, ContentImage, ContentPage, ImageSlot, ListFeedback } from "@/components/public-content/ui";
import { Pagination } from "@/components/public-content/pagination";
import styles from "@/components/public-content/content.module.css";
import { achievements, loadPhotoTour } from "@/features/public-content/source.server";
import { lastPage, pageHref, readPage } from "@/features/public-content/pagination";
import { pickPhoto } from "@/features/site-content/photo-helpers";

export const metadata = { title: "Prestasi" };
export const dynamic = "force-dynamic";

export default async function AchievementsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = readPage((await searchParams).page);
  const [result, tour] = await Promise.all([
    achievements.list({ page }),
    loadPhotoTour(),
  ]);
  if (page > lastPage(result)) redirect(pageHref("/prestasi", lastPage(result)));
  return (
    <ContentPage title="Prestasi" cover="achievements" coverPhoto={pickPhoto(tour.closeUps, 1)} intro="Publikasi prestasi mahasiswa Asrama Telkom University.">
      {result.items.length ? <ul className={styles.grid}>
        {result.items.map((item) => <li key={item.slug}>
          <article className={styles.card}>
            {item.thumbnail ? <ContentImage image={item.thumbnail} /> : <ImageSlot />}
            <ContentDate value={item.publishedAt} />
            <h2>{item.title}</h2>
            {item.summary && <p>{item.summary}</p>}
          </article>
        </li>)}
      </ul> : <ListFeedback message="Belum ada publikasi prestasi yang tersedia." />}
      <Pagination {...result} href={(target) => pageHref("/prestasi", target)} />
    </ContentPage>
  );
}
