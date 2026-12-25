import { dormBuildings } from "@/features/site-content/buildings";
import styles from "./site.module.css";

const categories = [
  ["perundungan", "Perundungan (bullying)"],
  ["kekerasan", "Kekerasan"],
  ["pelecehan-seksual", "Pelecehan seksual"],
  ["diskriminasi", "Diskriminasi"],
] as const;

// Form pengaduan isu sosial. Masih nonaktif sampai endpoint di docs/landing-page-api-contract.md (bagian 9) tersedia.
export function ReportForm() {
  return (
    <form className={styles.report} aria-label="Pengaduan isu sosial">
      <fieldset className={styles.reportFields} disabled>
        <label className={styles.reportField}>
          <span>Nama</span>
          <input type="text" name="nama" placeholder="Nama lengkap" />
        </label>
        <label className={styles.reportField}>
          <span>NIM</span>
          <input type="text" name="nim" inputMode="numeric" placeholder="Nomor induk mahasiswa" />
        </label>
        <label className={styles.reportField}>
          <span>Gedung</span>
          <select name="gedung" defaultValue="">
            <option value="">Pilih gedung</option>
            {dormBuildings.map((building) => (
              <option key={building.slug} value={building.slug}>{building.name} · {building.officialName}</option>
            ))}
          </select>
        </label>
        <label className={styles.reportField}>
          <span>Kategori</span>
          <select name="kategori" defaultValue="">
            <option value="">Pilih kategori</option>
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className={`${styles.reportField} ${styles.reportWide}`}>
          <span>Ceritakan isunya</span>
          <textarea name="cerita" rows={5} placeholder="Apa yang terjadi, kapan, dan di mana?" />
        </label>
        <label className={`${styles.reportField} ${styles.reportWide}`}>
          <span>Bukti foto/video (opsional)</span>
          <span className={styles.reportUpload}>
            Unggah foto atau video
            <input type="file" name="bukti" accept="image/*,video/*" multiple />
          </span>
        </label>
        <button type="submit" className={`${styles.btn3d} ${styles.btn3dRed} ${styles.reportWide}`}>Segera hadir</button>
      </fieldset>
    </form>
  );
}
