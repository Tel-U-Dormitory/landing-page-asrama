// Kontrak terkunci: docs/kontrak-api-aspirasi.md. Jangan mencatat isi atau IP.
export type AspirationInput = { category: string; buildingSlug: string | null; body: string };
export type AspirationResult = { ok: true; data: { received: true } }
  | { ok: false; code: string; fields: string[]; retryAfter?: number };

export function invalidFields(input: unknown): string[] {
  if (!input || typeof input !== "object" || Array.isArray(input)) return ["category", "buildingSlug", "body"];
  const value = input as Record<string, unknown>;
  const fields: string[] = [];
  if (!["SARAN", "KRITIK", "APRESIASI", "KELUHAN"].includes(String(value.category))) fields.push("category");
  if (value.buildingSlug !== null && (typeof value.buildingSlug !== "string" || !value.buildingSlug.trim())) fields.push("buildingSlug");
  if (typeof value.body !== "string" || value.body.trim().length < 10 || value.body.trim().length > 2000) fields.push("body");
  return fields;
}

export async function callAspirations(
  env: Record<string, string | undefined>, input: AspirationInput,
  headers: Record<string, string>, send: (url: string, options: RequestInit) => Promise<Response> = fetch,
): Promise<AspirationResult> {
  const off = { ok: false, code: "ASPIRATIONS_UNAVAILABLE", fields: [] as string[] } as const;
  const secret = env.REPORTS_SHARED_SECRET?.trim();
  const source = env.CMS_API_BASE_URL;
  if (!secret || !source || !/\/cms\/?$/.test(source)) return { ...off };
  const fields = invalidFields(input);
  if (fields.length) return { ok: false, code: "INVALID_ASPIRATION", fields };
  try {
    const response = await send(source.replace(/\/cms\/?$/, "/aspirations"), {
      method: "POST", cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(30_000),
      headers: { ...headers, "content-type": "application/json", "x-reports-token": secret },
      body: JSON.stringify({ category: input.category, buildingSlug: input.buildingSlug, body: input.body.trim() }),
    });
    const payload = await response.json();
    if (response.ok) return payload?.received === true ? { ok: true, data: { received: true } } : { ...off };
    const retry = response.headers.get("retry-after");
    const seconds = retry && /^\d+$/.test(retry) ? Number(retry)
      : retry ? Math.ceil((Date.parse(retry) - Date.now()) / 1000) : NaN;
    return { ok: false, code: typeof payload?.code === "string" ? payload.code : off.code,
      fields: Array.isArray(payload?.fields) ? payload.fields.filter((field: unknown): field is string => typeof field === "string") : [],
      ...(Number.isFinite(seconds) && seconds > 0 ? { retryAfter: seconds } : {}),
    };
  } catch { return { ...off }; }
}
