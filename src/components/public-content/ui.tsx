import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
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

// Bingkai seragam 3:2. Foto potret atau persegi ditampilkan utuh di atas salinan buramnya, bukan dipotong.
export function ContentImage({ image, sizes = "(max-width: 45rem) 91vw, 26rem", preload = false, className = "", ratio }: {
  image: PublicImage; sizes?: string; preload?: boolean; className?: string; ratio?: number;
}) {
  const tall = image.width / image.height < 1.2;
  return (
    <figure className={`${styles.frame} ${className}`} data-tall={tall ? "" : undefined} style={ratio ? { aspectRatio: ratio } : undefined}>
      {tall && <Image unoptimized className={styles.backdrop} src={image.url} alt="" aria-hidden="true" fill sizes={sizes} />}
      <Image unoptimized className={styles.photo} src={image.url} alt={image.alt} fill sizes={sizes} preload={preload} />
    </figure>
  );
}

// Foto utama di halaman detail: lanskap mengikuti rasio aslinya, potret memakai bingkai 3:2.
export function HeroImage({ image }: { image: PublicImage }) {
  const ratio = image.width / image.height;
  return <ContentImage image={image} className={styles.hero} sizes="(max-width: 56rem) 92vw, 56rem" preload
    ratio={ratio < 1.2 ? undefined : Math.min(2.2, Math.max(1.5, ratio))} />;
}

// Baris foto rata kiri-kanan. Lebar tiap foto mengikuti rasionya, jadi tidak ada yang terpotong.
export function PhotoGallery({ images }: { images: readonly (PublicImage & { caption?: string | null })[] }) {
  const pairs = images.length === 2 || images.length % 3 === 1;
  return (
    <div className={styles.gallery} style={{ "--row": pairs ? "15rem" : "11rem" } as CSSProperties}>
      {images.map((image, index) => (
        <figure key={`${index}-${image.url}`} style={{ "--ratio": image.width / image.height } as CSSProperties}>
          <Image unoptimized src={image.url} alt={image.alt} width={image.width} height={image.height} />
          {image.caption && <figcaption className={styles.caption}>{image.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

// Grid kartu. Satu-satunya item selalu tampil besar; latestFirst juga menonjolkan item pertama.
export function CardGrid<T extends { slug: string }>({ items, latestFirst = false, children }: {
  items: readonly T[]; latestFirst?: boolean; children: (item: T, options: { lead: boolean; latest: boolean }) => ReactNode;
}) {
  return (
    <ul className={styles.grid}>
      {items.map((item, index) => {
        const latest = latestFirst && index === 0;
        const single = items.length === 1;
        const lead = latest || single;
        return (
          <li key={item.slug} className={lead ? styles.leadItem : undefined} data-single={single ? "" : undefined}>
            {children(item, { lead, latest })}
          </li>
        );
      })}
    </ul>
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
