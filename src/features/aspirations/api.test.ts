import { expect, mock, test } from "bun:test";
import { callAspirations, invalidFields } from "./api";

const env = { CMS_API_BASE_URL: "https://resora.example/api/v1/public/cms/", REPORTS_SHARED_SECRET: "rahasia-rekaan" };
const input = { category: "SARAN", buildingSlug: null, body: "  Tambahkan tempat belajar bersama.  " };
const key = "8f52a2d0-109b-49dd-a757-a85e7abb1211";

test("aspirasi dikirim sesuai kontrak, tanpa identitas tambahan, cookie, atau cache", async () => {
  const send = mock(async (url: string | URL | Request, options?: RequestInit) => {
    expect(String(url)).toBe("https://resora.example/api/v1/public/aspirations");
    expect(options).toMatchObject({ method: "POST", credentials: "omit", redirect: "error", cache: "no-store" });
    expect(options?.headers).toMatchObject({ "x-reports-token": env.REPORTS_SHARED_SECRET, "idempotency-key": key, "x-reporter-ip": "203.0.113.7" });
    expect(JSON.parse(String(options?.body))).toEqual({ ...input, body: input.body.trim() });
    return Response.json({ received: true }, { status: 201 });
  });
  expect(await callAspirations(env, input, { "idempotency-key": key, "x-reporter-ip": "203.0.113.7" }, send)).toEqual({ ok: true, data: { received: true } });
  expect(send).toHaveBeenCalledTimes(1);
});

for (const [status, code] of [[400, "INVALID_ASPIRATION"], [401, "UNAUTHORIZED"], [405, "METHOD_NOT_ALLOWED"], [409, "IDEMPOTENCY_CONFLICT"], [429, "RATE_LIMITED"], [503, "ASPIRATIONS_UNAVAILABLE"]] as const) {
  test(`kode kontrak ${status} ${code} diteruskan bersama fields dan Retry-After`, async () => {
    const send = async () => Response.json({ code, fields: status === 400 ? ["body"] : [] }, { status, headers: status === 429 ? { "Retry-After": "125" } : {} });
    expect(await callAspirations(env, input, {}, send)).toEqual({ ok: false, code, fields: status === 400 ? ["body"] : [], ...(status === 429 ? { retryAfter: 125 } : {}) });
  });
}

test("tanpa konfigurasi tidak memanggil backend", async () => {
  const send = mock(async () => Response.json({ received: true }));
  for (const config of [{}, { ...env, REPORTS_SHARED_SECRET: " " }, { ...env, CMS_API_BASE_URL: "" }, { ...env, CMS_API_BASE_URL: "https://resora.example/wrong" }]) {
    expect(await callAspirations(config, input, {}, send)).toMatchObject({ ok: false, code: "ASPIRATIONS_UNAVAILABLE" });
  }
  expect(send).not.toHaveBeenCalled();
});

test("RESORA mati, timeout, JSON rusak, dan sukses palsu menjadi tidak tersedia", async () => {
  for (const send of [async () => { throw new Error("offline"); }, async () => { throw new DOMException("timeout", "TimeoutError"); }, async () => new Response("not json"), async () => Response.json({ received: false }), async () => Response.json({}, { status: 502 })]) {
    expect(await callAspirations(env, input, {}, send)).toMatchObject({ ok: false, code: "ASPIRATIONS_UNAVAILABLE" });
  }
});

test("validasi kategori, tujuan, dan batas isi setelah trim", async () => {
  expect(invalidFields(null)).toEqual(["category", "buildingSlug", "body"]);
  expect(invalidFields({ category: "LAIN", buildingSlug: "", body: " pendek " })).toEqual(["category", "buildingSlug", "body"]);
  for (const size of [10, 2000]) expect(invalidFields({ ...input, body: ` ${"a".repeat(size)} ` })).toEqual([]);
  const send = mock(async () => Response.json({ received: true }));
  expect(await callAspirations(env, { ...input, body: "a".repeat(2001) }, {}, send)).toMatchObject({ code: "INVALID_ASPIRATION", fields: ["body"] });
  expect(send).not.toHaveBeenCalled();
});
