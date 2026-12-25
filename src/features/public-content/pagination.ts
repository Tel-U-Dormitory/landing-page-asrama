export type PageQuery = { page?: number; pageSize?: number };
export type ContentPageResult<T> = {
  items: readonly T[];
  page: number;
  pageSize: number;
  total: number;
};

export function readPage(value?: string | string[]) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page <= 10_000 ? page : 1;
}

export function pageHref(path: string, page: number, category?: string) {
  const query = new URLSearchParams();
  if (category) query.set("kategori", category);
  if (page > 1) query.set("page", String(page));
  return `${path}${query.size ? `?${query}` : ""}`;
}

// Nomor halaman yang ditampilkan: awal, akhir, dan sekitar halaman aktif. null berarti ada nomor yang dilewati.
export function pageNumbers(page: number, pages: number): (number | null)[] {
  const from = Math.min(Math.max(2, page - 1), Math.max(2, pages - 3));
  const to = Math.max(Math.min(pages - 1, page + 1), Math.min(pages - 1, 4));
  const middle = Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
  return [
    1,
    ...(from > 3 ? [null] : from === 3 ? [2] : []),
    ...middle,
    ...(to < pages - 2 ? [null] : to === pages - 2 ? [pages - 1] : []),
    ...(pages > 1 ? [pages] : []),
  ];
}

export function lastPage(result: { total: number; pageSize: number }) {
  return Math.min(10_000, Math.max(1, Math.ceil(result.total / result.pageSize)));
}
