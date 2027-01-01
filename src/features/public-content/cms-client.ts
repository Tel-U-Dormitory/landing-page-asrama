import type { AchievementRepository } from "@/features/achievements/model";
import type { AnnouncementRepository } from "@/features/announcements/model";
import type { EventRepository, PublicEvent } from "@/features/events/model";
import type { Highlights } from "@/features/highlights/model";
import { parseHighlights } from "@/features/highlights/parse";
import type { NewsRepository, PublicImage } from "@/features/news/model";
import type { PublicSeniorResident, SeniorResidentRepository } from "@/features/senior-residents/model";
import type { Photo } from "@/features/site-content/story";
import type { ContentPageResult, PageQuery } from "./pagination";
import {
  type ActivityMediaItemDto,
  type BuildingDto,
  type ContentPageDto,
  type InfoItemDto,
  type PageSectionDto,
  type PhotoTourItemDto,
  toPhotos,
} from "./phase6-contracts";

// Transport is dependency-injected for contract tests. The public entry point
// source.server.ts enforces server-only and supplies configuration at request time.
export class CmsSourceError extends Error {
  constructor(public readonly code: string, public readonly status?: number) {
    super("Konten belum dapat dimuat saat ini.");
    this.name = "CmsSourceError";
  }
}

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const FOCUS_RE = /^(?:100(?:\.0+)?|[0-9]{1,2}(?:\.[0-9]+)?)% (?:100(?:\.0+)?|[0-9]{1,2}(?:\.[0-9]+)?)%$/;

function invalid(): never {
  console.error("[cms] invalid public response", { code: "CMS_INVALID_RESPONSE" });
  throw new CmsSourceError("CMS_INVALID_RESPONSE");
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return invalid();
  return value as Record<string, unknown>;
}
function text(value: unknown, allowEmpty = false): string {
  if (typeof value !== "string" || (!allowEmpty && !value.trim())) return invalid();
  return value;
}
function nullableText(value: unknown) { return value === null ? undefined : text(value, true); }
function nullableString(value: unknown): string | null { return value === null ? null : text(value, true); }
function slugField(value: unknown): string {
  const s = text(value);
  if (s.length > 240 || !SLUG_RE.test(s)) return invalid();
  return s;
}
function httpsUrl(value: unknown): string {
  const url = new URL(text(value));
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return invalid();
  return url.href;
}
function date(value: unknown) {
  if (value === null) return undefined;
  const result = text(value);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(result) || !/(?:Z|[+-]\d{2}:\d{2})$/.test(result) || !Number.isFinite(Date.parse(result))) return invalid();
  return result;
}
function image(value: unknown, requireAlt = false): PublicImage | undefined {
  if (value === null) return undefined;
  const input = record(value);
  const url = httpsUrl(input.url);
  if (!Number.isSafeInteger(input.width) || Number(input.width) <= 0 || !Number.isSafeInteger(input.height) || Number(input.height) <= 0) return invalid();
  return { url, alt: text(input.alt, !requireAlt), width: Number(input.width), height: Number(input.height) };
}
const categories = ["BERITA", "DOKUMENTASI", "PENGUMUMAN", "KEHIDUPAN_ASRAMA", "ORGANISASI_SR"];
function summary(value: unknown) {
  const input = record(value);
  const slug = slugField(input.slug);
  const section = text(input.section);
  if (section === "PRESTASI" ? input.category !== null : section !== "ARTIKEL" || !categories.includes(String(input.category))) return invalid();
  date(text(input.updatedAt));
  return {
    slug, section, category: input.category,
    title: text(input.title), summary: nullableText(input.summary),
    publishedAt: date(input.publishedAt), thumbnail: image(input.coverImage),
  };
}
function toCard(item: ReturnType<typeof summary>) {
  return { slug: item.slug, title: item.title, summary: item.summary, publishedAt: item.publishedAt, thumbnail: item.thumbnail };
}

function parseActivityMediaItem(value: unknown): ActivityMediaItemDto {
  const input = record(value);
  if (!Number.isSafeInteger(input.sortOrder) || Number(input.sortOrder) < 0) return invalid();
  const sortOrder = Number(input.sortOrder);
  const kind = text(input.kind);
  if (kind === "IMAGE") {
    const img = image(input.image, true);
    if (!img) return invalid();
    return { kind: "IMAGE", sortOrder, image: img, caption: nullableString(input.caption) };
  }
  if (kind === "YOUTUBE_VIDEO") {
    const youtubeId = text(input.youtubeId);
    if (!YOUTUBE_ID_RE.test(youtubeId)) return invalid();
    return {
      kind: "YOUTUBE_VIDEO",
      sortOrder,
      youtubeId,
      title: nullableString(input.title),
      caption: nullableString(input.caption),
      poster: image(input.poster, true) ?? null,
    };
  }
  if (kind === "UPLOADED_VIDEO") {
    const pb = record(input.playback);
    const method = text(pb.method);
    if (!["HTTP_RANGE", "HLS", "DASH"].includes(method)) return invalid();
    const width = pb.width === null ? null : Number(pb.width);
    const height = pb.height === null ? null : Number(pb.height);
    const durationSeconds = pb.durationSeconds === null ? null : Number(pb.durationSeconds);
    if (width !== null && (!Number.isSafeInteger(width) || width < 1)) return invalid();
    if (height !== null && (!Number.isSafeInteger(height) || height < 1)) return invalid();
    if (durationSeconds !== null && (!Number.isSafeInteger(durationSeconds) || durationSeconds < 1)) return invalid();
    return {
      kind: "UPLOADED_VIDEO",
      sortOrder,
      playback: {
        method: method as "HTTP_RANGE" | "HLS" | "DASH",
        url: httpsUrl(pb.url),
        contentType: text(pb.contentType),
        width,
        height,
        durationSeconds,
      },
      title: nullableString(input.title),
      caption: nullableString(input.caption),
      poster: image(input.poster, true) ?? null,
    };
  }
  return invalid();
}

function parseEventSummary(value: unknown): PublicEvent {
  const input = record(value);
  return {
    slug: slugField(input.slug),
    title: text(input.title),
    summary: nullableText(input.summary),
    startsAt: date(text(input.startsAt)),
    thumbnail: image(input.coverImage, true),
  };
}

function parseBuilding(value: unknown): BuildingDto {
  const input = record(value);
  const groupRaw = input.group;
  if (groupRaw !== null && groupRaw !== "Putra" && groupRaw !== "Putri") return invalid();
  if (!Number.isSafeInteger(input.sortOrder) || Number(input.sortOrder) < 0) return invalid();
  return {
    slug: slugField(input.slug),
    name: text(input.name),
    campusCode: input.campusCode === null ? null : text(input.campusCode),
    officialName: input.officialName === null ? null : text(input.officialName),
    group: groupRaw,
    sortOrder: Number(input.sortOrder),
  };
}

// Foto yang alamatnya tidak sah cukup kembali ke inisial, tidak menggagalkan daftar.
// Alamat dari server CMS sendiri diterima walau http, supaya bisa dicoba secara lokal.
function residentPhoto(value: unknown, baseUrl: string | undefined) {
  if (typeof value !== "string") return undefined;
  try {
    return baseUrl && new URL(value).origin === new URL(baseUrl).origin ? value : httpsUrl(value);
  } catch {
    return undefined;
  }
}

function parseResident(value: unknown, baseUrl: string | undefined): PublicSeniorResident {
  const input = record(value);
  return {
    slug: slugField(input.slug),
    name: text(input.name),
    role: text(input.role),
    buildingSlug: slugField(input.buildingSlug),
    buildingName: text(input.buildingName),
    periodLabel: text(input.periodLabel),
    photoUrl: residentPhoto(input.photoUrl, baseUrl),
  };
}

function parseInfoItem(value: unknown): InfoItemDto {
  const input = record(value);
  return { title: text(input.title), text: nullableString(input.text) };
}

function parsePageSection<Key extends string>(value: unknown, allowedKeys: readonly Key[]): PageSectionDto<Key> {
  const input = record(value);
  const key = text(input.key) as Key;
  if (!allowedKeys.includes(key)) return invalid();
  if (!Array.isArray(input.items)) return invalid();
  return { key, intro: text(input.intro, true), items: input.items.map(parseInfoItem) };
}

function parsePhotoTourItem(value: unknown): PhotoTourItemDto {
  const input = record(value);
  const img = image(input.image, true);
  if (!img) return invalid();
  const focus = text(input.focus);
  if (!FOCUS_RE.test(focus)) return invalid();
  if (!Number.isSafeInteger(input.sortOrder) || Number(input.sortOrder) < 0) return invalid();
  return {
    image: img,
    title: text(input.title),
    narrative: text(input.narrative, true),
    focus,
    sortOrder: Number(input.sortOrder),
  };
}

export type PublicPhotoTour = {
  aerial: Photo[];
  closeUps: Photo[];
};

export interface BuildingCatalogRepository {
  list(): Promise<readonly BuildingDto[]>;
}

export interface StructuredPageRepository {
  get(slug: "asrama" | "senior-resident"): Promise<ContentPageDto | undefined>;
}

export interface PhotoTourRepository {
  getAsrama(): Promise<PublicPhotoTour | undefined>;
}

export interface HighlightsRepository {
  get(now?: Date): Promise<Highlights>;
}

export function createCmsRepositories(
  getBaseUrl: () => string | undefined,
  fetcher: (url: string, options: RequestInit) => Promise<Response> = fetch,
  timeoutMs = 5_000,
): {
  news: NewsRepository;
  announcements: AnnouncementRepository;
  achievements: AchievementRepository;
  events: EventRepository;
  buildings: BuildingCatalogRepository;
  seniorResidents: SeniorResidentRepository;
  pages: StructuredPageRepository;
  photoTour: PhotoTourRepository;
  highlights: HighlightsRepository;
} {
  async function request(path: string, query?: URLSearchParams, allow404 = false) {
    try {
      const configured = getBaseUrl();
      if (!configured) throw new CmsSourceError("CMS_NOT_CONFIGURED");
      let base: URL;
      try { base = new URL(configured); } catch { throw new CmsSourceError("CMS_CONFIG_INVALID"); }
      if (!["http:", "https:"].includes(base.protocol) || base.username || base.password || base.search || base.hash) throw new CmsSourceError("CMS_CONFIG_INVALID");
      const url = `${base.href.replace(/\/$/, "")}/${path}${query && query.size > 0 ? `?${query}` : ""}`;
      const response = await fetcher(url, { headers: { Accept: "application/json" }, cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(timeoutMs) });
      if (allow404 && response.status === 404) return undefined;
      if (!response.ok) throw new CmsSourceError("CMS_HTTP_ERROR", response.status);
      try { return await response.json() as unknown; }
      catch (error) {
        if (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name)) throw error;
        return invalid();
      }
    } catch (error) {
      const failure = error instanceof CmsSourceError ? error : new CmsSourceError(error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name) ? "CMS_TIMEOUT" : "CMS_NETWORK_ERROR");
      console.error("[cms] upstream request failed", { code: failure.code, status: failure.status });
      throw failure;
    }
  }

  async function list(filter: Record<string, string>, accepts: (item: ReturnType<typeof summary>) => boolean, query: PageQuery = {}) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;
    if (!Number.isSafeInteger(page) || page < 1 || page > 10_000 || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50) throw new CmsSourceError("CMS_QUERY_INVALID");
    try {
      const payload = record(await request("contents", new URLSearchParams({ ...filter, page: String(page), pageSize: String(pageSize) })));
      if (!Array.isArray(payload.items) || payload.page !== page || payload.pageSize !== pageSize || !Number.isSafeInteger(payload.total) || Number(payload.total) < payload.items.length || payload.items.length > pageSize) return invalid();
      const items = payload.items.map(summary);
      if (!items.every(accepts)) return invalid();
      return { items, page, pageSize, total: Number(payload.total) };
    } catch (error) {
      if (error instanceof CmsSourceError) throw error;
      return invalid();
    }
  }

  async function listEventPage(query: PageQuery = {}): Promise<ContentPageResult<PublicEvent>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;
    if (!Number.isSafeInteger(page) || page < 1 || page > 10_000 || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50) throw new CmsSourceError("CMS_QUERY_INVALID");
    try {
      const payload = record(await request("events", new URLSearchParams({ page: String(page), pageSize: String(pageSize) })));
      if (!Array.isArray(payload.items) || payload.page !== page || payload.pageSize !== pageSize || !Number.isSafeInteger(payload.total) || Number(payload.total) < payload.items.length || payload.items.length > pageSize) return invalid();
      return { items: payload.items.map(parseEventSummary), page, pageSize, total: Number(payload.total) };
    } catch (error) {
      if (error instanceof CmsSourceError) throw error;
      return invalid();
    }
  }

  const buildingsRepo: BuildingCatalogRepository = {
    async list() {
      try {
        const payload = record(await request("buildings"));
        if (!Array.isArray(payload.items)) return invalid();
        return payload.items.map(parseBuilding).sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
      } catch (error) {
        if (error instanceof CmsSourceError) throw error;
        return invalid();
      }
    },
  };

  const isNews = (item: ReturnType<typeof summary>) => item.section === "ARTIKEL" && ["BERITA", "DOKUMENTASI"].includes(String(item.category));
  return {
    news: {
      async list(query) {
        const result = await list({ section: "ARTIKEL", categories: "BERITA,DOKUMENTASI" }, isNews, query);
        return { ...result, items: result.items.map(toCard) };
      },
      async find(slug) {
        if (slug.length > 240 || !SLUG_RE.test(slug)) return undefined;
        try {
          const raw = await request(`contents/${encodeURIComponent(slug)}`, undefined, true);
          if (raw === undefined) return undefined;
          const item = summary(raw);
          if (item.slug !== slug) return invalid();
          if (!isNews(item)) return undefined;
          const detail = record(raw);
          if (!Array.isArray(detail.images)) return invalid();
          return { ...toCard(item), body: text(detail.body), gallery: detail.images.map((value) => image(value) ?? invalid()) };
        } catch (error) {
          if (error instanceof CmsSourceError) throw error;
          return invalid();
        }
      },
    },
    announcements: {
      async list(query) {
        const result = await list({ section: "ARTIKEL", category: "PENGUMUMAN" }, (item) => item.section === "ARTIKEL" && item.category === "PENGUMUMAN", query);
        return { ...result, items: result.items.map((item) => ({ slug: item.slug, title: item.title, summary: text(item.summary), publishedAt: item.publishedAt })) };
      },
    },
    achievements: {
      async list(query) {
        const result = await list({ section: "PRESTASI" }, (item) => item.section === "PRESTASI" && item.category === null, query);
        return { ...result, items: result.items.map(toCard) };
      },
    },
    events: {
      async list(query) {
        return (await listEventPage(query)).items;
      },
      listPage: listEventPage,
      async find(slug) {
        if (slug.length > 240 || !SLUG_RE.test(slug)) return undefined;
        try {
          const raw = await request(`events/${encodeURIComponent(slug)}`, undefined, true);
          if (raw === undefined) return undefined;
          const item = parseEventSummary(raw);
          if (item.slug !== slug) return invalid();
          const detail = record(raw);
          if (!Array.isArray(detail.media)) return invalid();
          const media = detail.media.map(parseActivityMediaItem).sort((a, b) => a.sortOrder - b.sortOrder);
          return { ...item, description: nullableText(detail.description), media };
        } catch (error) {
          if (error instanceof CmsSourceError) throw error;
          return invalid();
        }
      },
    },
    buildings: buildingsRepo,
    seniorResidents: {
      async buildings() {
        return (await buildingsRepo.list()).map(({ slug, name }) => ({ slug, name }));
      },
      async list(buildingSlug) {
        if (buildingSlug !== undefined && (buildingSlug.length > 240 || !SLUG_RE.test(buildingSlug))) return [];
        try {
          const query = buildingSlug ? new URLSearchParams({ building: buildingSlug }) : undefined;
          const payload = record(await request("senior-residents", query));
          if (!Array.isArray(payload.items)) return invalid();
          return payload.items.map((item) => parseResident(item, getBaseUrl()));
        } catch (error) {
          if (error instanceof CmsSourceError) throw error;
          return invalid();
        }
      },
    },
    pages: {
      async get(slug) {
        try {
          const raw = await request(`pages/${encodeURIComponent(slug)}`, undefined, true);
          if (raw === undefined) return undefined;
          const payload = record(raw);
          if (payload.slug !== slug || !Array.isArray(payload.sections) || payload.sections.length === 0) return invalid();
          if (slug === "asrama") {
            const sections = payload.sections.map((s) => parsePageSection(s, ["dorm-life", "sr-organization"] as const));
            if (sections.length > 2) return invalid();
            return { slug: "asrama", sections: sections as ContentPageDto extends { slug: "asrama"; sections: infer S } ? S : never };
          }
          const sections = payload.sections.map((s) => parsePageSection(s, ["sr-roles"] as const));
          if (sections.length !== 1) return invalid();
          return { slug: "senior-resident", sections: sections as [PageSectionDto<"sr-roles">] };
        } catch (error) {
          if (error instanceof CmsSourceError) throw error;
          return invalid();
        }
      },
    },
    highlights: {
      async get(now) {
        const payload = record(await request("highlights"));
        if (!Array.isArray(payload.items)) return invalid();
        return parseHighlights(payload, undefined, now);
      },
    },
    photoTour: {
      async getAsrama() {
        try {
          const raw = await request("photo-tours/asrama", undefined, true);
          if (raw === undefined) return undefined;
          const payload = record(raw);
          if (payload.slug !== "asrama" || !Array.isArray(payload.aerial) || !Array.isArray(payload.closeUps)) return invalid();
          if (payload.aerial.length < 3 || payload.closeUps.length < 2) return invalid();
          return {
            aerial: toPhotos(payload.aerial.map(parsePhotoTourItem)),
            closeUps: toPhotos(payload.closeUps.map(parsePhotoTourItem)),
          };
        } catch (error) {
          if (error instanceof CmsSourceError) throw error;
          return invalid();
        }
      },
    },
  };
}
