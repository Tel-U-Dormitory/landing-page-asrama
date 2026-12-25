import { notFound } from "next/navigation";
import { ActivityMediaGallery } from "@/components/public-content/activity-media";
import { ContentDate, ContentPage, HeroImage } from "@/components/public-content/ui";
import styles from "@/components/public-content/content.module.css";
import type { ActivityMediaItemDto } from "@/features/public-content/phase6-contracts";
import { events } from "@/features/public-content/source.server";

export const dynamic = "force-dynamic";

export default async function EventDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await events.find(slug);
  if (!event) notFound();

  // Foto sampul tampil sekali sebagai foto utama; galeri hanya berisi media lainnya.
  const hero = event.thumbnail;
  const isHero = (item: ActivityMediaItemDto) => item.kind === "IMAGE" && item.image.url === hero?.url;
  const heroCaption = event.media?.find(isHero)?.caption;
  const others = event.media?.filter((item) => !isHero(item)) ?? [];

  return (
    <ContentPage title={event.title} back={{ href: "/events", label: "Semua kegiatan" }} shareable>
      <article className={styles.article}>
        {hero && <HeroImage image={hero} />}
        {heroCaption && <p className={styles.caption}>{heroCaption}</p>}
        <div className={styles.articleBody}>
          <ContentDate value={event.startsAt} />
          {event.description && <p className={styles.body}>{event.description}</p>}
        </div>
        {others.length > 0 && (
          <section className={styles.gallerySection} aria-labelledby="dokumentasi">
            <h2 id="dokumentasi">Dokumentasi kegiatan</h2>
            <ActivityMediaGallery media={others} />
          </section>
        )}
      </article>
    </ContentPage>
  );
}
