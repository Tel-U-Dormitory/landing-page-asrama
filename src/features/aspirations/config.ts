// Aspirasi tidak bergantung pada kontak darurat pengaduan.
export function aspirationEnabled(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.REPORTS_SHARED_SECRET?.trim());
}
