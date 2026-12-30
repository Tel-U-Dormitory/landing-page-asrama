import { expect, test } from "bun:test";
import spec from "../../../docs/phase6-public-api.openapi.json";
import { aerial, closeUps } from "@/features/site-content/story";
import { dormBuildings } from "@/features/site-content/buildings";
import {
  coreCmsEndpoints, phase6Endpoints, toExplorerBuilding, toInfoItems, toPhotos,
  toPublicBuilding, toPublicEvent, toPublicEventDetail, toPublicResident,
  type ActivityMediaItemDto, type BuildingDto, type ContentPageDto, type EventDetailDto, type PhotoTourDto,
} from "./phase6-contracts";

test("canonical OpenAPI 3.1 contains all core operational and planned endpoints with anonymous GET only", () => {
  const allExpected = [...Object.values(coreCmsEndpoints), ...Object.values(phase6Endpoints)].sort();
  expect(Object.keys(spec.paths).sort()).toEqual(allExpected);

  const paths = spec.paths as Record<
    string,
    {
      get: {
        security: unknown[];
        "x-implementation-status": string;
        responses: Record<string, { headers?: { "Cache-Control"?: { schema?: { const?: string }; $ref?: string } } }>;
      };
    }
  >;

  for (const [path, operation] of Object.entries(paths)) {
    expect(Object.keys(operation)).toEqual(["get"]);
    expect(operation.get.security).toEqual([]);
    const cacheHeader = operation.get.responses["200"]?.headers?.["Cache-Control"];
    if (path === coreCmsEndpoints.taxonomy) {
      expect(operation.get["x-implementation-status"]).toBe("operational");
      expect(cacheHeader?.schema?.const).toBe("public, max-age=60, stale-while-revalidate=60");
    } else {
      expect(cacheHeader?.$ref).toBe("#/components/headers/NoStore");
      const operationalPaths = new Set<string>([
        ...Object.values(coreCmsEndpoints),
        ...Object.values(phase6Endpoints),
      ]);
      const expectedStatus = operationalPaths.has(path) ? "operational" : "planned";
      expect(operation.get["x-implementation-status"]).toBe(expectedStatus);
    }
  }

  // Dangling refs otherwise make the contract unusable.
  const components = spec.components as Record<string, Record<string, unknown>>;
  for (const match of JSON.stringify(spec).matchAll(/"\$ref":"#\/components\/([^"/]+)\/([^"/]+)"/g)) {
    const [, section, name] = match;
    expect(section && name && name in (components[section] ?? {})).toBe(true);
  }
});

test("event wire nulls and discriminated media fit contract and private fields are not spread", () => {
  const media: ActivityMediaItemDto[] = [
    {
      kind: "IMAGE",
      sortOrder: 0,
      image: { url: "https://cdn.example.com/public/cms/a.jpg", alt: "Foto", width: 1600, height: 900 },
      caption: null,
    },
    {
      kind: "YOUTUBE_VIDEO",
      sortOrder: 1,
      youtubeId: "dQw4w9WgXcQ",
      title: "Aftermovie",
      caption: null,
      poster: null,
    },
    {
      kind: "UPLOADED_VIDEO",
      sortOrder: 2,
      playback: {
        method: "HTTP_RANGE",
        url: "https://cdn.example.com/public/cms/clip.mp4",
        contentType: "video/mp4",
        width: 1280,
        height: 720,
        durationSeconds: 60,
      },
      title: "Clip",
      caption: null,
      poster: null,
    },
  ];
  const event = {
    slug: "test-event", title: "[TEST] Event", summary: null,
    startsAt: "2026-12-06T01:00:00Z", description: null, coverImage: null, media,
    roster: ["PRIVATE"], createdByUserId: "PRIVATE", visibility: "VISIBLE",
  } satisfies EventDetailDto & { roster: string[]; createdByUserId: string; visibility: string };
  expect(toPublicEvent(event)).toEqual({ slug: event.slug, title: event.title, startsAt: event.startsAt, summary: undefined });
  expect(toPublicEventDetail(event)).toEqual({ ...toPublicEvent(event), description: undefined });
  expect(JSON.stringify(toPublicEventDetail(event))).not.toContain("PRIVATE");
});

test("SR mapping retains exactly the seven public fields even with unexpected account data", () => {
  const profile = {
    slug: "test-sr", name: "[TEST] Profil", role: "Senior Resident",
    buildingSlug: "gedung-1", buildingName: "Gedung 1", periodLabel: "2026/2027",
    photoUrl: "https://resora.example/sr/test-sr/photo/a",
    nim: "PRIVATE", email: "PRIVATE", phone: "PRIVATE", userId: "PRIVATE",
  };
  const result = toPublicResident(profile);
  expect(Object.keys(result).sort()).toEqual(["slug", "name", "role", "buildingSlug", "buildingName", "periodLabel", "photoUrl"].sort());
  expect(JSON.stringify(result)).not.toContain("PRIVATE");
});

test("building DTO serves both the existing explorer, SR filter, and unconfigured active buildings", () => {
  const buildings: BuildingDto[] = dormBuildings.map((building, sortOrder) => ({ ...building, sortOrder }));
  expect(buildings.map(toExplorerBuilding)).toEqual(dormBuildings);
  expect(buildings.map(toPublicBuilding)).toEqual(dormBuildings.map(({ slug, name }) => ({ slug, name })));
  expect(buildings).toHaveLength(18);

  const unconfigured: BuildingDto = {
    slug: "gedung-13", name: "Gedung 13", campusCode: null, officialName: null, group: null, sortOrder: 1000,
  };
  expect(toExplorerBuilding(unconfigured)).toEqual({
    slug: "gedung-13", name: "Gedung 13", campusCode: null, officialName: null, group: null,
  });
});

test("fixed page slots preserve existing title/text shape, editorial plain text and empty cards", () => {
  const page = {
    slug: "asrama", sections: [
      { key: "dorm-life", intro: "[TEST] Intro", items: [{ title: "[TEST] Card", text: null }, { title: "[TEST] Literal", text: "<script>literal</script>" }] },
      { key: "sr-organization", intro: "", items: [] },
    ],
  } satisfies ContentPageDto;
  expect(toInfoItems(page.sections[0])).toEqual([{ title: "[TEST] Card", text: undefined }, { title: "[TEST] Literal", text: "<script>literal</script>" }]);
  expect(toInfoItems(page.sections[1])).toEqual([]);
});

test("photo contract preserves current narratives/focus and hero indexing without mutating input", () => {
  function wire(items: typeof aerial) {
    return items.map((photo, sortOrder) => ({ image: { url: photo.src, alt: photo.alt, width: 1600, height: 900 }, title: photo.title, narrative: photo.text, focus: photo.focus, sortOrder }));
  }
  // Existing local assets prove view-model compatibility, not public API URL validity.
  const tour = { slug: "asrama", aerial: wire(aerial).reverse(), closeUps: wire(closeUps).reverse() } satisfies PhotoTourDto;
  const original = JSON.stringify(tour);
  const sized = (items: typeof aerial, source: PhotoTourDto["aerial"]) => items.map((item) => {
    const { width, height } = source.find(({ image }) => image.url === item.src)!.image;
    return { ...item, width, height };
  });
  expect(toPhotos(tour.aerial)).toEqual(sized(aerial, tour.aerial));
  expect(toPhotos(tour.closeUps)).toEqual(sized(closeUps, tour.closeUps));
  expect(JSON.stringify(tour)).toBe(original);
  expect(spec.components.schemas.PhotoTour.properties.aerial.minItems).toBe(3);
  expect(spec.components.schemas.PhotoTour.properties.closeUps.minItems).toBe(2);
  expect(toPhotos(tour.aerial)[2]).toBeDefined();
  expect(toPhotos(tour.closeUps)[1]).toBeDefined();
});
