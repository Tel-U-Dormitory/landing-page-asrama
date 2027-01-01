// Consumer contract synchronized with RESORA v2 canonical OpenAPI 3.1 (P01).
// Planned endpoints are NOT connected to source.server.ts until backend implementation exists.
import type { PublicEvent } from "@/features/events/model";
import type { PublicImage } from "@/features/news/model";
import type { PublicBuilding, PublicSeniorResident } from "@/features/senior-residents/model";
import type { InfoItem } from "@/features/site-content/content";
import type { Photo } from "@/features/site-content/story";
import type { ContentPageResult, PageQuery } from "./pagination";

export const coreCmsEndpoints = {
  taxonomy: "/api/v1/public/cms/taxonomy",
  contents: "/api/v1/public/cms/contents",
  content: "/api/v1/public/cms/contents/{slug}",
} as const;

export const phase6Endpoints = {
  events: "/api/v1/public/cms/events",
  event: "/api/v1/public/cms/events/{slug}",
  seniorResidents: "/api/v1/public/cms/senior-residents",
  buildings: "/api/v1/public/cms/buildings",
  page: "/api/v1/public/cms/pages/{slug}",
  photoTour: "/api/v1/public/cms/photo-tours/asrama",
  highlights: "/api/v1/public/cms/highlights",
} as const;

export type EventListQuery = PageQuery;
export type SeniorResidentListQuery = { building?: string };

export type ActivityImageAttachmentDto = {
  kind: "IMAGE";
  sortOrder: number;
  image: PublicImage;
  caption: string | null;
};

export type ActivityYouTubeVideoAttachmentDto = {
  kind: "YOUTUBE_VIDEO";
  sortOrder: number;
  youtubeId: string;
  title: string | null;
  caption: string | null;
  poster: PublicImage | null;
};

export type UploadedVideoPlaybackMethod = "HTTP_RANGE" | "HLS" | "DASH";

export type UploadedVideoPlaybackDto = {
  method: UploadedVideoPlaybackMethod;
  url: string;
  contentType: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
};

export type ActivityUploadedVideoAttachmentDto = {
  kind: "UPLOADED_VIDEO";
  sortOrder: number;
  playback: UploadedVideoPlaybackDto;
  title: string | null;
  caption: string | null;
  poster: PublicImage | null;
};

export type ActivityMediaItemDto =
  | ActivityImageAttachmentDto
  | ActivityYouTubeVideoAttachmentDto
  | ActivityUploadedVideoAttachmentDto;

export type EventSummaryDto = {
  slug: string;
  title: string;
  summary: string | null;
  startsAt: string;
  coverImage: PublicImage | null;
};

export type EventDetailDto = EventSummaryDto & {
  description: string | null;
  media: readonly ActivityMediaItemDto[];
};

export type EventListDto = ContentPageResult<EventSummaryDto>;
export type SeniorResidentListDto = { items: readonly PublicSeniorResident[] };

// Rich enough for the existing explorer and SR building filter.
// Missing supplemental metadata for newly added active Identity buildings is null, never fabricated.
export type BuildingDto = PublicBuilding & {
  campusCode: string | null;
  officialName: string | null;
  group: "Putra" | "Putri" | null;
  sortOrder: number;
};
export type BuildingListDto = { items: readonly BuildingDto[] };
export type InfoItemDto = { title: string; text: string | null };
export type PageSectionDto<Key extends string> = {
  key: Key;
  intro: string;
  items: readonly InfoItemDto[];
};
export type DormitoryPageDto = {
  slug: "asrama";
  sections:
    | readonly [PageSectionDto<"dorm-life">]
    | readonly [PageSectionDto<"sr-organization">]
    | readonly [PageSectionDto<"dorm-life">, PageSectionDto<"sr-organization">];
};
export type SeniorResidentPageDto = {
  slug: "senior-resident";
  sections: readonly [PageSectionDto<"sr-roles">];
};
export type ContentPageDto = DormitoryPageDto | SeniorResidentPageDto;
export type PhotoTourItemDto = {
  image: PublicImage;
  title: string;
  narrative: string;
  focus: string;
  sortOrder: number;
};
export type PhotoTourDto = {
  slug: "asrama";
  aerial: readonly PhotoTourItemDto[];
  closeUps: readonly PhotoTourItemDto[];
};

// Map validated wire DTOs to the existing view models. Explicit projections
// prevent accidental field spreading if a future backend adds internal data.
export function toPublicEvent(item: EventSummaryDto): PublicEvent {
  return { slug: item.slug, title: item.title, summary: item.summary ?? undefined, startsAt: item.startsAt };
}
export function toPublicEventDetail(item: EventDetailDto): PublicEvent {
  return { ...toPublicEvent(item), description: item.description ?? undefined };
}
export function toPublicResident(item: PublicSeniorResident): PublicSeniorResident {
  return {
    slug: item.slug, name: item.name, role: item.role,
    buildingSlug: item.buildingSlug, buildingName: item.buildingName, periodLabel: item.periodLabel, photoUrl: item.photoUrl,
  };
}
export function toPublicBuilding(item: BuildingDto): PublicBuilding {
  return { slug: item.slug, name: item.name };
}
export function toExplorerBuilding(item: BuildingDto) {
  return { slug: item.slug, name: item.name, campusCode: item.campusCode, officialName: item.officialName, group: item.group };
}
export function toInfoItems(section: PageSectionDto<string>): InfoItem[] {
  return section.items.map((item) => ({ title: item.title, text: item.text ?? undefined }));
}
export function toPhotos(items: readonly PhotoTourItemDto[]): Photo[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder).map((item) => ({
    src: item.image.url, alt: item.image.alt, focus: item.focus, title: item.title, text: item.narrative,
    width: item.image.width, height: item.image.height,
  }));
}
