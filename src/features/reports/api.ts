// Panggilan server ke RESORA (docs/kontrak-api-pengaduan.md). Isi laporan tidak pernah dicatat.
export type ReportResult<T> = { ok: true; data: T } | { ok: false; code: string; fields: string[] };

export async function callReports<T>(
  env: Record<string, string | undefined>,
  path: "" | "/uploads",
  body: unknown,
  headers: Record<string, string>,
  send: typeof fetch = fetch,
): Promise<ReportResult<T>> {
  const unavailable = { ok: false, code: "REPORTS_UNAVAILABLE", fields: [] } as const;
  const base = env.CMS_API_BASE_URL?.replace(/\/cms\/?$/, "/reports");
  const secret = env.REPORTS_SHARED_SECRET?.trim();
  if (!base || !secret) return { ...unavailable, fields: [] };
  try {
    const response = await send(`${base}${path}`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json", "x-reports-token": secret },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    const payload = await response.json();
    if (response.ok) return { ok: true, data: payload as T };
    return {
      ok: false,
      code: typeof payload?.code === "string" ? payload.code : unavailable.code,
      fields: Array.isArray(payload?.fields) ? payload.fields.map(String) : [],
    };
  } catch {
    return { ...unavailable, fields: [] };
  }
}
