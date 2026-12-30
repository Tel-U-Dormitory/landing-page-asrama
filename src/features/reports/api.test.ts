import { expect, test } from "bun:test";
import { callReports } from "./api";

const env = { CMS_API_BASE_URL: "http://resora/api/v1/public/cms", REPORTS_SHARED_SECRET: "rahasia" };

test("mengirim ke endpoint reports dengan token, dan meneruskan kode galat", async () => {
  let seen: { url: string; headers: Record<string, string> } | undefined;
  const reply = (status: number, body: unknown) =>
    (async (url: string, init: RequestInit) => {
      seen = { url, headers: init.headers as Record<string, string> };
      return Response.json(body, { status });
    }) as unknown as typeof fetch;

  expect(await callReports(env, "", {}, {}, reply(201, { referenceCode: "PGD-TEST22" })))
    .toEqual({ ok: true, data: { referenceCode: "PGD-TEST22" } });
  expect(seen?.url).toBe("http://resora/api/v1/public/reports");
  expect(seen?.headers["x-reports-token"]).toBe("rahasia");
  expect(await callReports(env, "/uploads", {}, {}, reply(413, { code: "EVIDENCE_TOO_LARGE" })))
    .toEqual({ ok: false, code: "EVIDENCE_TOO_LARGE", fields: [] });
});

test("tanpa konfigurasi atau saat RESORA mati, hasilnya tidak tersedia", async () => {
  const down = (async () => { throw new Error("mati"); }) as unknown as typeof fetch;
  for (const result of [await callReports({}, "", {}, {}, down), await callReports(env, "", {}, {}, down)])
    expect(result).toEqual({ ok: false, code: "REPORTS_UNAVAILABLE", fields: [] });
});

test("parts dan complete memakai endpoint kontrak dan hanya uploadId di payload", async () => {
  for (const [path, data] of [["/uploads/parts", { parts: [{ partNumber: 2, url: "https://storage.example/part2" }] }], ["/uploads/complete", { completed: true }]] as const) {
    const send = (async (url: string, init: RequestInit) => {
      expect(url).toBe(`http://resora/api/v1/public/reports${path}`);
      expect(JSON.parse(String(init.body))).toEqual({ uploadId: "uji" });
      expect((init.headers as Record<string, string>)["x-reports-token"]).toBe("rahasia");
      expect(init.cache).toBe("no-store");
      expect(init.credentials).toBe("omit");
      expect(init.redirect).toBe("error");
      return Response.json(data);
    }) as unknown as typeof fetch;
    expect(await callReports(env, path, { uploadId: "uji" }, {}, send)).toEqual({ ok: true, data });
  }
});

test("429 mem-parse header Retry-After detik numerik maupun HTTP-date", async () => {
  const numeric = (async () => Response.json({ code: "RATE_LIMITED" }, { status: 429, headers: { "retry-after": "120" } })) as unknown as typeof fetch;
  expect(await callReports(env, "", {}, {}, numeric)).toEqual({ ok: false, code: "RATE_LIMITED", fields: [], retryAfter: 120 });

  const future = new Date(Date.now() + 90_000).toUTCString();
  const httpDate = (async () => Response.json({ code: "RATE_LIMITED" }, { status: 429, headers: { "retry-after": future } })) as unknown as typeof fetch;
  const dateResult = await callReports(env, "", {}, {}, httpDate);
  expect(dateResult.ok).toBe(false);
  if (!dateResult.ok) {
    expect(dateResult.code).toBe("RATE_LIMITED");
    expect(dateResult.retryAfter).toBeGreaterThanOrEqual(85);
    expect(dateResult.retryAfter).toBeLessThanOrEqual(95);
  }

  const invalid = (async () => Response.json({ code: "RATE_LIMITED" }, { status: 429, headers: { "retry-after": "bukan-angka" } })) as unknown as typeof fetch;
  expect(await callReports(env, "", {}, {}, invalid)).toEqual({ ok: false, code: "RATE_LIMITED", fields: [] });
});

test("CMS_API_BASE_URL tanpa akhiran /cms ditolak sebelum memanggil fetch", async () => {
  let called = false;
  const send = (async () => { called = true; return Response.json({}); }) as unknown as typeof fetch;
  const bad = { CMS_API_BASE_URL: "http://resora/api/v1/public/other", REPORTS_SHARED_SECRET: "rahasia" };
  expect(await callReports(bad, "", {}, {}, send)).toEqual({ ok: false, code: "REPORTS_UNAVAILABLE", fields: [] });
  expect(called).toBe(false);
});
