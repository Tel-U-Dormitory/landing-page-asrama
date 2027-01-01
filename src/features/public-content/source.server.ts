import "server-only";
import { cache } from "react";
import type { Highlights } from "@/features/highlights/model";
import type { Photo } from "@/features/site-content/story";
import { createCmsRepositories } from "./cms-client";

const repositories = createCmsRepositories(() => process.env.CMS_API_BASE_URL);

export const {
  news,
  announcements,
  achievements,
  events,
  buildings,
  seniorResidents,
  pages,
  photoTour,
  highlights,
} = repositories;

// Request-scoped cached loader so RootLayout, ContentPage, and page bodies share one
// origin fetch per request without ever crashing or falling back to hardcoded fixtures.
export const loadPhotoTour = cache(async (): Promise<{
  aerial: Photo[];
  closeUps: Photo[];
  failed: boolean;
}> => {
  try {
    const tour = await photoTour.getAsrama();
    return tour
      ? { aerial: tour.aerial, closeUps: tour.closeUps, failed: false }
      : { aerial: [], closeUps: [], failed: false };
  } catch {
    return { aerial: [], closeUps: [], failed: true };
  }
});

// Sorotan yang gagal dimuat disembunyikan, bukan diganti contoh. Galatnya sudah dicatat cms-client.
export async function loadHighlights(): Promise<Highlights> {
  try {
    return await highlights.get();
  } catch {
    return { items: [], registration: null };
  }
}
