import { dummyHighlightsPayload } from "./dummy";
import type { Highlights } from "./model";
import { parseHighlights } from "./parse";

// Sementara API Sorotan belum ada (DRAF docs/kontrak-api-sorotan.md), section hanya terisi
// bila data dummy sengaja dinyalakan. Tanpa itu section tersembunyi, bukan diam-diam memakai contoh.
export async function loadHighlights(env: Record<string, string | undefined> = process.env, now = new Date()): Promise<Highlights> {
  if (env.SOROTAN_DUMMY?.trim().toLowerCase() === "true") return parseHighlights(dummyHighlightsPayload, undefined, now);
  return { items: [], registration: null };
}
