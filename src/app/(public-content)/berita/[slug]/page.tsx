import { notFound } from "next/navigation";
import { ContentDate, ContentPage, HeroImage, PhotoGallery } from "@/components/public-content/ui";
import styles from "@/components/public-content/content.module.css";
import { splitPhotos } from "@/features/news/model";
import { news } from "@/features/public-content/source.server";

export const dynamic = "force-dynamic";

export default async function NewsDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await news.find(slug);
  if (!article) notFound();

  const { hero, others } = splitPhotos(article);

  return (
    <ContentPage title={article.title} back={{ href: "/berita", label: "Semua berita" }} shareable>
      <article className={styles.article}>
        {hero && <HeroImage image={hero} />}
        <div className={styles.articleBody}>
          <ContentDate value={article.publishedAt} />
          {article.body.split(/\r?\n[^\S\n]*\r?\n/).filter((text) => text.trim()).map((text, index) => (
            <p key={index} className={styles.body}>{text.trim()}</p>
          ))}
        </div>
        {others.length > 0 && (
          <section className={styles.gallerySection} aria-labelledby="dokumentasi">
            <h2 id="dokumentasi">Dokumentasi kegiatan</h2>
            <PhotoGallery images={others} />
          </section>
        )}
      </article>
    </ContentPage>
  );
}
