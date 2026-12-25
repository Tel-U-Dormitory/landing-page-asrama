import { DetailLink } from "@/components/public-content/detail-link";
import { ContentDate, ContentImage, ImageSlot } from "@/components/public-content/ui";
import styles from "@/components/public-content/content.module.css";
import type { PublicNewsSummary } from "./model";

export function NewsCard({ article, lead = false, latest = false }: { article: PublicNewsSummary; lead?: boolean; latest?: boolean }) {
  return (
    <article className={`${styles.card} ${lead ? styles.lead : styles.compact}`}>
      {article.thumbnail
        ? <ContentImage image={article.thumbnail} preload={lead} sizes={lead ? "(max-width: 62rem) 91vw, 52rem" : undefined} />
        : <ImageSlot />}
      <div className={styles.cardText}>
        <div className={styles.leadMeta}>
          {latest && <span className={styles.badge}>Terbaru</span>}
          <ContentDate value={article.publishedAt} />
        </div>
        <h2><DetailLink href={`/berita/${encodeURIComponent(article.slug)}`} title={article.title} /></h2>
        {article.summary && <p>{article.summary}</p>}
      </div>
    </article>
  );
}
