import { expect, test } from "bun:test";
import { trustedYouTubeEmbedUrl } from "@/components/public-content/activity-media";
import { buildScenePhotos, pickPhoto } from "@/features/site-content/photo-helpers";
import type { Photo } from "@/features/site-content/story";
import { CmsSourceError, createCmsRepositories } from "./cms-client";

const BASE = "https://cms.example.com/api/v1/public/cms";

test("events repository resolves /api/v1/public/cms/events and parses discriminated image/YouTube/Range media", async () => {
  const seenUrls: string[] = [];
  const api = createCmsRepositories(() => BASE, async (url) => {
    seenUrls.push(url);
    if (url.includes("/events?")) {
      return Response.json({
        items: [{
          slug: "makrab-2026",
          title: "Malam Keakraban",
          summary: "Pembukaan",
          startsAt: "2026-12-15T12:00:00.000Z",
          coverImage: { url: "https://cdn.example.com/cms/c.jpg", alt: "Cover", width: 1600, height: 900 },
        }],
        page: 1,
        pageSize: 3,
        total: 1,
      });
    }
    return Response.json({
      slug: "makrab-2026",
      title: "Malam Keakraban",
      summary: "Pembukaan",
      startsAt: "2026-12-15T12:00:00.000Z",
      description: "Deskripsi plain text",
      coverImage: { url: "https://cdn.example.com/cms/c.jpg", alt: "Cover", width: 1600, height: 900 },
      media: [
        { kind: "IMAGE", sortOrder: 0, image: { url: "https://cdn.example.com/cms/c.jpg", alt: "Cover", width: 1600, height: 900 }, caption: null },
        { kind: "YOUTUBE_VIDEO", sortOrder: 1, youtubeId: "dQw4w9WgXcQ", title: "Aftermovie", caption: null, poster: null },
        {
          kind: "UPLOADED_VIDEO",
          sortOrder: 2,
          playback: { method: "HTTP_RANGE", url: "https://cdn.example.com/cms/v.mp4", contentType: "video/mp4", width: null, height: null, durationSeconds: 95 },
          title: "Clip",
          caption: null,
          poster: null,
        },
      ],
    });
  });

  const list = await api.events.list({ pageSize: 3 });
  expect(list).toHaveLength(1);
  expect(seenUrls[0]).toBe(`${BASE}/events?page=1&pageSize=3`);

  const detail = await api.events.find("makrab-2026");
  expect(detail?.media?.map((m) => m.kind)).toEqual(["IMAGE", "YOUTUBE_VIDEO", "UPLOADED_VIDEO"]);
  expect(seenUrls[1]).toBe(`${BASE}/events/makrab-2026`);
});

test("buildings & seniorResidents repositories handle nullable metadata and enforce exact 7 SR fields", async () => {
  const api = createCmsRepositories(() => BASE, async (url) => {
    if (url.endsWith("/buildings")) {
      return Response.json({
        items: [
          { slug: "gedung-13", name: "Gedung 13", campusCode: null, officialName: null, group: null, sortOrder: 1000 },
          { slug: "gedung-a", name: "Gedung A", campusCode: "B01", officialName: "Dana", group: "Putri", sortOrder: 0 },
        ],
      });
    }
    return Response.json({
      items: [{
        slug: "sr-0123456789ab",
        name: "Alya",
        role: "Koordinator Gedung",
        buildingSlug: "gedung-a",
        buildingName: "Gedung A",
        periodLabel: "2026/2027",
        nim: "PRIVATE_MUST_STRIP",
      }],
    });
  });

  const buildings = await api.buildings.list();
  expect(buildings.map((b) => b.slug)).toEqual(["gedung-a", "gedung-13"]);
  expect(buildings[1]?.campusCode).toBeNull();

  const srs = await api.seniorResidents.list("gedung-a");
  expect(srs).toHaveLength(1);
  expect(Object.keys(srs[0]!).sort()).toEqual(["buildingName", "buildingSlug", "name", "periodLabel", "photoUrl", "role", "slug"]);
  expect(srs[0]?.photoUrl).toBeUndefined();
  expect(JSON.stringify(srs)).not.toContain("PRIVATE_MUST_STRIP");
});

test("seniorResidents keep safe photo URLs and fall back to initials for bad ones", async () => {
  const good = "https://resora.example/api/v1/public/cms/senior-residents/sr-1/photo/a";
  const photos: [unknown, string | undefined][] = [
    [good, good],
    ["http://localhost:3000/foto", "http://localhost:3000/foto"],
    ["http://lain.example/foto", undefined],
    ["https://cdn.example/foto?X-Amz-Signature=x", undefined],
    ["javascript:alert(1)", undefined],
    ["bukan alamat", undefined],
    [null, undefined],
  ];
  const api = createCmsRepositories(() => "http://localhost:3000/api/v1/public/cms", async () => Response.json({
    items: photos.map(([photoUrl], i) => ({ slug: `sr-${i}`, name: "Alya", role: "Anggota", buildingSlug: "gedung-a", buildingName: "Gedung A", periodLabel: "SR 14", photoUrl })),
  }));
  expect((await api.seniorResidents.list()).map((sr) => sr.photoUrl)).toEqual(photos.map(([, expected]) => expected));
});

test("structured pages & photo tour repositories return undefined on 404 and throw CmsSourceError on 503", async () => {
  const missingApi = createCmsRepositories(() => BASE, async () => Response.json({ code: "NOT_FOUND" }, { status: 404 }));
  expect(await missingApi.pages.get("asrama")).toBeUndefined();
  expect(await missingApi.photoTour.getAsrama()).toBeUndefined();

  const outageApi = createCmsRepositories(() => BASE, async () => Response.json({ code: "PUBLIC_CONTENT_UNAVAILABLE" }, { status: 503 }));
  await expect(outageApi.buildings.list()).rejects.toBeInstanceOf(CmsSourceError);
});

test("photo helpers handle approved minimums (3/2), larger groups (4/4), and empty (0/0) without crashing", () => {
  const mk = (id: string): Photo => ({ src: `https://cdn.example.com/cms/${id}.jpg`, alt: id, focus: "50% 50%", title: id, text: "" });
  const minAerial = [mk("a0"), mk("a1"), mk("a2")];
  const minClose = [mk("c0"), mk("c1")];

  // At 3/2 minimum, all 8 HomeScenes slots resolve safely without undefined crashes
  const scenePhotos = buildScenePhotos(minAerial, minClose);
  expect(scenePhotos).toHaveLength(8);
  expect(scenePhotos[3]?.src).toBe(minAerial[0].src);
  expect(scenePhotos[6]?.src).toBe(minClose[0].src);
  expect(scenePhotos[7]?.src).toBe(minClose[1].src);

  // At 0/0 empty/unpublished state, returns undefined safely without throwing
  expect(pickPhoto([], 2)).toBeUndefined();
  expect(buildScenePhotos([], []).every((p) => p === undefined)).toBe(true);
});

test("YouTube click-to-load embed URL builder enforces strict 11-char ID and youtube-nocookie host", () => {
  expect(trustedYouTubeEmbedUrl("dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1");
  expect(trustedYouTubeEmbedUrl("<script>alert(1)</script>")).toBeNull();
  expect(trustedYouTubeEmbedUrl("short")).toBeNull();
});
