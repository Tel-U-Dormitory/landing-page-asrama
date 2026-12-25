export type PublicImage = { url: string; alt: string; width: number; height: number };

import type { ContentPageResult, PageQuery } from "@/features/public-content/pagination";

export type PublicNewsSummary = {
  slug: string;
  title: string;
  summary?: string;
  publishedAt?: string;
  thumbnail?: PublicImage;
};

export type PublicNews = PublicNewsSummary & { body: string; gallery?: readonly PublicImage[] };

// Foto pertama menjadi foto utama; galeri hanya berisi foto lain, tanpa pengulangan.
export function splitPhotos({ thumbnail, gallery = [] }: Pick<PublicNews, "thumbnail" | "gallery">): { hero?: PublicImage; others: PublicImage[] } {
  const unique = new Map([...(thumbnail ? [thumbnail] : []), ...gallery].map((image) => [image.url, image]));
  const [hero, ...others] = unique.values();
  return { hero, others };
}

export interface NewsRepository {
  list(query?: PageQuery): Promise<ContentPageResult<PublicNewsSummary>>;
  find(slug: string): Promise<PublicNews | undefined>;
}
