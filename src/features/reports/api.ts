// Panggilan server ke RESORA (docs/kontrak-api-pengaduan.md). Isi laporan tidak pernah dicatat.
export type ReportResult<T> = { ok: true; data: T } | { ok: false; code: string; fields: string[]; retryAfter?: number };

export async function callReports<T>(
  env: Record<string, string | undefined>,
  path: "" | "/uploads" | "/uploads/parts" | "/uploads/complete",
  body: unknown,
  headers: Record<string, string>,
  send: typeof fetch = fetch,
): Promise<ReportResult<T>> {
  const unavailable = { ok: false, code: "REPORTS_UNAVAILABLE", fields: [] } as const;
  const source = env.CMS_API_BASE_URL;
  const secret = env.REPORTS_SHARED_SECRET?.trim();
  if (!secret || !source || !/\/cms\/?$/.test(source)) return { ...unavailable, fields: [] };
  const base = source.replace(/\/cms\/?$/, "/reports");
  try {
    const response = await send(`${base}${path}`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json", "x-reports-token": secret },
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    const payload = await response.json();
    if (response.ok) return { ok: true, data: payload as T };
    const retry = response.headers.get("retry-after")?.trim();
    const seconds = retry && /^\d+$/.test(retry) ? Number(retry)
      : retry ? Math.ceil((Date.parse(retry) - Date.now()) / 1000) : NaN;
    return {
      ok: false,
      code: typeof payload?.code === "string" ? payload.code : unavailable.code,
      fields: Array.isArray(payload?.fields) ? payload.fields.map(String) : [],
      ...(Number.isFinite(seconds) && seconds > 0 ? { retryAfter: seconds } : {}),
    };
  } catch {
    return { ...unavailable, fields: [] };
  }
}
