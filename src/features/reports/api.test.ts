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
