import { ContentDate, ContentPage, ListFeedback } from "@/components/public-content/ui";
import styles from "@/components/public-content/content.module.css";
import { CategoryTabs } from "@/components/site/category-tabs";
import { NewsCard } from "@/features/news/news-card";
import { announcements, news } from "@/features/public-content/source.server";

export const metadata = { title: "Berita dan Pengumuman" };
export const dynamic = "force-dynamic";

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string | string[] }>;
}) {
  const { kategori } = await searchParams;
  const active = kategori === "pengumuman" ? "pengumuman" : "berita";
  const articles = active === "berita" ? await news.list() : [];
  const notices = active === "pengumuman" ? await announcements.list() : [];

  return (
    <ContentPage title="Berita dan Pengumuman" cover="news" intro="Ikuti kabar, dokumentasi, dan pengumuman resmi dari asrama.">
      <CategoryTabs
        label="Kategori"
        scroll={false}
        items={[
          { href: "/berita", label: "Berita", active: active === "berita" },
          { href: "/berita?kategori=pengumuman", label: "Pengumuman", active: active === "pengumuman" },
        ]}
      />

      {active === "berita" ? (
        articles.length ? (
          <ul className={styles.grid}>
            {articles.map((article) => <li key={article.slug}><NewsCard article={article} /></li>)}
          </ul>
        ) : <ListFeedback message="Belum ada berita yang diterbitkan." />
      ) : notices.length ? (
        <ul className={styles.list}>
          {notices.map((item, index) => (
            <li key={index} className={styles.card}>
              <ContentDate value={item.publishedAt} />
              <h2>{item.title}</h2>
              <p>{item.summary}</p>
            </li>
          ))}
        </ul>
      ) : <ListFeedback message="Belum ada pengumuman resmi yang diterbitkan." />}
    </ContentPage>
  );
}
