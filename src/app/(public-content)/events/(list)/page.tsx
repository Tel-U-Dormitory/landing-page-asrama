import { redirect } from "next/navigation";
import { Pagination } from "@/components/public-content/pagination";
import { ContentPage, ListFeedback } from "@/components/public-content/ui";
import styles from "@/components/public-content/content.module.css";
import { EventCard } from "@/features/events/event-card";
import { lastPage, pageHref, readPage } from "@/features/public-content/pagination";
import { events, loadPhotoTour } from "@/features/public-content/source.server";
import { pickPhoto } from "@/features/site-content/photo-helpers";

export const metadata = { title: "Kegiatan" };
export const dynamic = "force-dynamic";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const page = readPage((await searchParams).page);
  const [result, tour] = await Promise.all([
    events.listPage
      ? events.listPage({ page, pageSize: 12 })
      : events.list({ page, pageSize: 12 }).then((items) => ({ items, page, pageSize: 12, total: 0 })),
    loadPhotoTour(),
  ]);
  if (result.total > 0 && page > lastPage(result)) {
    redirect(pageHref("/events", lastPage(result)));
  }

  return (
    <ContentPage title="Kegiatan" cover="events" coverPhoto={pickPhoto(tour.closeUps, 0)} intro="Jelajahi agenda kegiatan publik Telkom University Dormitory.">
      {result.items.length ? (
        <ul className={styles.grid}>
          {result.items.map((event) => <li key={event.slug}><EventCard event={event} /></li>)}
        </ul>
      ) : <ListFeedback message="Belum ada kegiatan publik." />}
      <Pagination {...result} href={(target) => pageHref("/events", target)} />
    </ContentPage>
  );
}
