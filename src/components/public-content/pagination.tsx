import Link from "next/link";
import { lastPage, pageNumbers } from "@/features/public-content/pagination";
import styles from "./content.module.css";

const RESULTS_ID = "daftar";

type ListProps = { page: number; pageSize: number; total: number };

// Awal daftar: tujuan scroll setiap pindah halaman, sekaligus memberi tahu posisi pembaca.
export function ResultsCount({ page, pageSize, total, noun }: ListProps & { noun: string }) {
  if (total <= pageSize) return null;
  const first = (page - 1) * pageSize + 1;
  return (
    <div id={RESULTS_ID} className={styles.results}>
      <p className={styles.count} role="status" aria-atomic="true">
        Menampilkan {first}–{Math.min(total, page * pageSize)} dari {total} {noun}
      </p>
    </div>
  );
}

export function Pagination({ page, pageSize, total, href }: ListProps & { href: (page: number) => string }) {
  const pages = lastPage({ total, pageSize });
  if (pages <= 1) return null;
  const target = (value: number) => `${href(value)}#${RESULTS_ID}`;
  return (
    <nav className={styles.pagination} aria-label="Navigasi halaman daftar">
      {page > 1 && <Link className={styles.back} prefetch={false} href={target(page - 1)} rel="prev">← Sebelumnya</Link>}
      <ul className={styles.pages}>
        {pageNumbers(page, pages).map((value, index) => (
          <li key={value ?? `lewati-${index}`}>
            {value === null
              ? <span aria-hidden="true">…</span>
              : <Link prefetch={false} href={target(value)} aria-label={`Halaman ${value}`} aria-current={value === page ? "page" : undefined}>{value}</Link>}
          </li>
        ))}
      </ul>
      {page < pages && <Link className={styles.back} prefetch={false} href={target(page + 1)} rel="next">Berikutnya →</Link>}
    </nav>
  );
}
