import Image from "next/image";
import type { CSSProperties } from "react";
import contentStyles from "@/components/public-content/content.module.css";
import { CardGrid, ContentDate, ContentImage, ImageSlot } from "@/components/public-content/ui";
import { DetailLink } from "@/components/public-content/detail-link";
import { HighlightsSection } from "@/components/site/highlights";
import { HomeSection, SectionFeedback } from "@/components/site/home-section";
import { InfoGrid } from "@/components/site/info-grid";
import { HomeScenes } from "@/components/site/scenes";
import styles from "@/components/site/site.module.css";
import { EventCard } from "@/features/events/event-card";
import { loadHighlights } from "@/features/highlights/source";
import { hasHighlights } from "@/features/highlights/parse";
import { NewsCard } from "@/features/news/news-card";
import { toInfoItems } from "@/features/public-content/phase6-contracts";
import { announcements, events, loadPhotoTour, news, pages } from "@/features/public-content/source.server";
import { pickPhoto } from "@/features/site-content/photo-helpers";
import { safeLoad } from "@/features/site-content/safe-load";

export const dynamic = "force-dynamic";

const vars = (values: Record<string, string | number>) => values as CSSProperties;

const failedMessage = "Konten belum dapat dimuat saat ini.";

export default async function HomePage() {
  const [eventList, newsList, announcementList, asramaPageResult, tour, highlights] = await Promise.all([
    safeLoad(() => events.list({ pageSize: 3 })),
    safeLoad(async () => (await news.list({ pageSize: 4 })).items),
    safeLoad(async () => (await announcements.list({ pageSize: 3 })).items),
    safeLoad(async () => {
      const page = await pages.get("asrama");
      return page && page.slug === "asrama" ? page.sections : [];
    }),
    loadPhotoTour(),
    loadHighlights(),
  ]);

  const featured = newsList.items.find((article) => article.thumbnail) ?? newsList.items[0];
  const otherNews = newsList.items.filter((article) => article !== featured).slice(0, 3);
  const dormLifeSection = asramaPageResult.items.find((s) => s.key === "dorm-life");
  const srOrgSection = asramaPageResult.items.find((s) => s.key === "sr-organization");
  const newsFloatAerial = pickPhoto(tour.aerial, 2);
  const newsFloatCloseUp = pickPhoto(tour.closeUps, 0);

  // Bagian tanpa konten tidak ditampilkan; bagian yang gagal dimuat tetap diberi tahu.
  const showEvents = eventList.items.length > 0 || eventList.failed;
  const showNews = otherNews.length > 0 || newsList.failed;
  const showAnnouncements = announcementList.items.length > 0 || announcementList.failed;
  const showDormLife = Boolean(dormLifeSection) || asramaPageResult.failed;
  const showHighlights = hasHighlights(highlights);
  const nothing = !showEvents && !featured && !showHighlights && !showNews && !showAnnouncements && !showDormLife;

  return (
    <main id="konten">
      <HomeScenes aerial={tour.aerial} closeUps={tour.closeUps} />

      <section id="kabar" className={styles.newsHero} data-tone="dark" aria-labelledby="kabar-judul">
        {newsFloatAerial && (
          <span className={styles.floatCard} aria-hidden="true" style={vars({ "--w": "clamp(6.5rem, 14vw, 16rem)", "--ar": 1.35, "--r": "-8deg", left: "3.5%", top: "16%" })}>
            <Image unoptimized src={newsFloatAerial.src} alt="" fill sizes="(max-width: 48rem) 30vw, 17vw" style={{ objectPosition: newsFloatAerial.focus }} />
          </span>
        )}
        {newsFloatCloseUp && (
          <span className={styles.floatCard} aria-hidden="true" style={vars({ "--w": "clamp(5.5rem, 13vw, 12rem)", "--ar": 0.85, "--r": "7deg", "--t": "8s", right: "5%", top: "20%" })}>
            <Image unoptimized src={newsFloatCloseUp.src} alt="" fill sizes="(max-width: 48rem) 26vw, 13vw" style={{ objectPosition: newsFloatCloseUp.focus }} />
          </span>
        )}
        <h2 id="kabar-judul">Kabar asrama</h2>
        <p>Kegiatan, berita, dan pengumuman terbaru dari Telkom University Dormitory.</p>
      </section>

      <div className={styles.sheet} data-tone="light">
        {nothing && (
          <div className={`${styles.section} ${styles.container}`}>
            <SectionFeedback message="Belum ada kabar yang diterbitkan." />
          </div>
        )}

        {featured && (
          <HomeSection id="unggulan" title="Konten unggulan">
            <article className={styles.featured}>
              {featured.thumbnail ? <ContentImage image={featured.thumbnail} sizes="(max-width: 48rem) 91vw, 46rem" /> : <ImageSlot />}
              <div className={styles.featuredText}>
                <ContentDate value={featured.publishedAt} />
                <h3><DetailLink href={`/berita/${encodeURIComponent(featured.slug)}`} title={featured.title} /></h3>
                {featured.summary && <p>{featured.summary}</p>}
                <span className={styles.featuredMore} aria-hidden="true">Baca selengkapnya</span>
              </div>
            </article>
          </HomeSection>
        )}

        {showEvents && <HomeSection id="kegiatan" title="Kegiatan terbaru" href="/events">
          {eventList.items.length ? (
            <CardGrid items={eventList.items.slice(0, 3)}>{(event, { lead }) => <EventCard event={event} lead={lead} />}</CardGrid>
          ) : <SectionFeedback message={failedMessage} />}
        </HomeSection>}

        {showHighlights && <HighlightsSection items={highlights.items} registration={highlights.registration} />}

        {showNews && (
          <HomeSection id="berita" title="Berita dan dokumentasi" href="/berita">
            {otherNews.length ? (
              <CardGrid items={otherNews}>{(article, { lead }) => <NewsCard article={article} lead={lead} />}</CardGrid>
            ) : <SectionFeedback message={failedMessage} />}
          </HomeSection>
        )}

        {showAnnouncements && <HomeSection id="pengumuman" title="Pengumuman" href="/berita?kategori=pengumuman">
          {announcementList.items.length ? (
            <ul className={contentStyles.list}>
              {announcementList.items.slice(0, 3).map((item) => (
                <li key={item.slug} className={contentStyles.card}>
                  <ContentDate value={item.publishedAt} />
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </li>
              ))}
            </ul>
          ) : <SectionFeedback message={failedMessage} />}
        </HomeSection>}

        {showDormLife && <HomeSection id="asrama" title="Kehidupan asrama" href="/asrama" linkLabel="Jelajahi asrama">
          {dormLifeSection ? (
            <>
              {dormLifeSection.intro && <p className={styles.intro}>{dormLifeSection.intro}</p>}
              <InfoGrid items={toInfoItems(dormLifeSection)} />
            </>
          ) : <SectionFeedback message={failedMessage} />}
        </HomeSection>}
      </div>

      {(srOrgSection || asramaPageResult.failed) && <section className={styles.band} data-tone="dark" aria-labelledby="organisasi-judul">
        <div className={`${styles.container} ${styles.bandInner}`}>
          <div className={styles.sectionHead}>
            <h2 id="organisasi-judul">Organisasi Senior Resident</h2>
          </div>
          {srOrgSection ? (
            <>
              {srOrgSection.intro && <p className={styles.intro}>{srOrgSection.intro}</p>}
              <InfoGrid items={toInfoItems(srOrgSection)} />
            </>
          ) : <SectionFeedback message={failedMessage} />}
        </div>
      </section>}
    </main>
  );
}
