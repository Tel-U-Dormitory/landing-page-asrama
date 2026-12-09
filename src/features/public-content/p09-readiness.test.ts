import { describe, expect, it } from "bun:test";
import nextConfig from "../../../next.config";
import { CmsSourceError, createCmsRepositories } from "./cms-client";

describe("P09 infrastructure and media readiness", () => {
  it("supports all three deployment topologies without source changes", async () => {
    const origins = [
      "http://localhost:3000/api/v1/public/cms",
      "http://resora-server:3000/api/v1/public/cms",
      "https://resora.telkomdormitory.com/api/v1/public/cms",
    ];

    for (const origin of origins) {
      const seen: string[] = [];
      const repos = createCmsRepositories(
        () => origin,
        async (url) => {
          seen.push(url);
          return new Response(JSON.stringify({ items: [] }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        },
      );
      const buildings = await repos.buildings.list();
      expect(buildings).toEqual([]);
      expect(seen).toEqual([`${origin}/buildings`]);
    }
  });

  it("rejects CMS_API_BASE_URL containing credentials, query strings, or hashes", async () => {
    const invalidOrigins = [
      "https://user:pass@resora.telkomdormitory.com/api/v1/public/cms",
      "https://resora.telkomdormitory.com/api/v1/public/cms?debug=1",
      "https://resora.telkomdormitory.com/api/v1/public/cms#frag",
      "ftp://resora.telkomdormitory.com/api/v1/public/cms",
    ];

    for (const origin of invalidOrigins) {
      const repos = createCmsRepositories(() => origin);
      let caught: unknown;
      try {
        await repos.buildings.list();
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(CmsSourceError);
      expect((caught as CmsSourceError).code).toBe("CMS_CONFIG_INVALID");
    }
  });

  it("configures narrow CSP for YouTube nocookie embeds, HTTPS video media, and framing", async () => {
    expect(nextConfig.output).toBe("standalone");
    expect(nextConfig.poweredByHeader).toBe(false);
    const rules = await nextConfig.headers?.();
    const csp = rules
      ?.flatMap((r) => r.headers)
      .find((h) => h.key.toLowerCase() === "content-security-policy")?.value;
    expect(csp).toBeDefined();
    expect(csp).toContain("frame-src 'self' https://www.youtube-nocookie.com");
    expect(csp).toContain("media-src 'self' https:");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
