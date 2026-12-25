import { DetailLink } from "@/components/public-content/detail-link";
import { ContentDate, ContentImage, ImageSlot } from "@/components/public-content/ui";
import styles from "@/components/public-content/content.module.css";
import type { PublicEvent } from "./model";

export function EventCard({ event, lead = false }: { event: PublicEvent; lead?: boolean }) {
  return (
    <article className={`${styles.card} ${lead ? styles.lead : styles.compact}`}>
      {event.thumbnail ? <ContentImage image={event.thumbnail} /> : <ImageSlot />}
      <div className={styles.cardText}>
        <ContentDate value={event.startsAt} />
        <h2><DetailLink href={`/events/${encodeURIComponent(event.slug)}`} title={event.title} /></h2>
        {event.summary && <p>{event.summary}</p>}
      </div>
    </article>
  );
}
