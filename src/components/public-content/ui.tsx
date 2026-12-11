import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicImage } from "@/features/news/model";
import type { Photo } from "@/features/site-content/story";
import { ShareLink } from "@/components/site/share-link";
import styles from "./content.module.css";

const coverLabels = {
  dormitory: "Telkom University Dormitory",
  achievements: "Telkom University Dormitory",
  residents: "Kehidupan asrama",
  events: "Agenda asrama",
  news: "Kabar asrama",
} as const;

type ContentPageProps = {
  title: string;
  children: ReactNode;
  shareable?: boolean;
  cover?: keyof typeof coverLabels;
  coverPhoto?: Photo;
  intro?: string;
  back?: { href: string; label: string };
  afterContent?: ReactNode;
};

export function ContentPage({ title, children, shareable = false, cover, coverPhoto, intro, back, afterContent }: ContentPageProps) {
  const coverLabel = cover ? coverLabels[cover] : undefined;
  return (
    <main id="konten">
      <div className={styles.page}>
        <header className={styles.masthead} data-cover={coverPhoto ? cover : undefined} data-parallax={coverPhoto ? undefined : ""}>
          <div className={styles.mastheadCopy}>
            {back && <Link className={styles.back} href={back.href} prefetch={false}>← {back.label}</Link>}
            {coverLabel && <p className={styles.eyebrow}>{coverLabel}</p>}
            <h1>{title}</h1>
            {intro && <p className={styles.lede}>{intro}</p>}
            {shareable && <ShareLink />}
          </div>
          {coverPhoto && (
            <figure className={styles.cover} data-parallax>
              <Image unoptimized src={coverPhoto.src} alt={coverPhoto.alt} fill preload
                sizes="(max-width: 45rem) 91vw, 46vw" style={{ objectPosition: coverPhoto.focus }} />
            </figure>
          )}
        </header>
        <div className={styles.pageContent} data-tone="light">{children}</div>
      </div>
      {afterContent}
    </main>
  );
}

export function ContentDate({ value }: { value?: string }) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <time className={styles.date} dateTime={value}>
      {new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(date)}
    </time>
  );
}

export function ContentImage({ image }: { image: PublicImage }) {
  return (
    <figure className={styles.media} data-parallax>
      <Image unoptimized src={image.url} alt={image.alt} width={image.width} height={image.height} />
    </figure>
  );
}

export function ListFeedback({ message }: { message: string }) {
  return <p className={styles.notice}>{message}</p>;
}

export function ContentLoading() {
  return <main id="konten" className={styles.page}><p role="status">Memuat konten…</p></main>;
}

// Kotak kosong pengganti gambar. Murni CSS, tanpa file. Diganti gambar asli saat admin mengunggah.
export function ImageSlot() {
  return <div className={styles.slot} aria-hidden="true" />;
}
