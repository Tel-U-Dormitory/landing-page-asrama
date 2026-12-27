"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { sendReport, startUploads, verifyReportHuman } from "@/features/reports/actions";
import { RecaptchaBox, type RecaptchaHandle } from "./recaptcha-box";
import styles from "./site.module.css";

const categories = [
  ["BULLYING", "Perundungan (bullying)"],
  ["VIOLENCE", "Kekerasan"],
  ["SEXUAL_HARASSMENT", "Pelecehan seksual"],
  ["DISCRIMINATION", "Diskriminasi"],
] as const;

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTOS = 5;
const MAX_BYTES = 10 * 1024 * 1024;

const messages: Record<string, string> = {
  INVALID_REPORT: "Ada isian yang belum pas. Periksa lagi, ya.",
  UPLOAD_EXPIRED: "Unggahan fotonya kedaluwarsa. Tekan Kirim sekali lagi.",
  IDEMPOTENCY_CONFLICT: "Laporan sebelumnya sudah tersimpan. Muat ulang halaman untuk membuat laporan baru.",
  EVIDENCE_TOO_LARGE: "Ukuran tiap foto maksimal 10 MB.",
  EVIDENCE_TYPE_UNSUPPORTED: "Foto harus JPEG, PNG, atau WebP.",
  HUMAN_REQUIRED: "Verifikasinya sudah kedaluwarsa. Centang lagi kotak \"Saya bukan robot\", lalu kirim.",
  HUMAN_FAILED: "Verifikasi belum berhasil. Centang lagi kotak \"Saya bukan robot\", lalu kirim.",
};
const fallback = "Laporan belum terkirim. Isianmu masih ada; coba lagi sebentar, atau hubungi kontak di atas.";
const captchaLoadError = "Kotak verifikasi gagal dimuat. Periksa koneksi lalu muat ulang halaman, atau hubungi kontak di atas.";

// Batas kiriman: isian tetap ada, pelapor diberi waktu tunggu dan kontak darurat.
function limitMessage(code: string, retryAfter: number | undefined, emergencyContact: string) {
  const minutes = Math.max(1, Math.ceil((retryAfter ?? 60) / 60));
  const who = code === "SITE_RATE_LIMITED" ? "dari jaringan ini dalam 10 menit terakhir" : "dalam waktu singkat";
  return `Terlalu banyak laporan ${who}. Isianmu masih ada; coba kirim lagi sekitar ${minutes} menit lagi. `
    + `Kalau mendesak, hubungi: ${emergencyContact}`;
}

type Failure = { code: string; retryAfter?: number };

// Form yang panjang diganti pesan pendek, jadi fokus dipindah supaya kodenya terlihat.
const reveal = (node: HTMLElement | null) => node?.focus();

export function ReportForm({ buildings, formKey, siteKey, emergencyContact }: {
  buildings: readonly { slug: string; name: string }[]; formKey: string;
  // null berarti verifikasi tidak dipakai (lokal tanpa kunci).
  siteKey: string | null; emergencyContact: string;
}) {
  // Belum terhidrasi berarti belum bisa mengirim.
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  // Kirim ulang foto yang sama memakai unggahan yang sama, jadi tidak membuat laporan ganda.
  const uploaded = useRef<{ photos: File[]; ids: string[] } | null>(null);
  // Token dicentang pelapor, lalu ditukar sekali dengan cookie untuk isian ini.
  const [token, setToken] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const captcha = useRef<RecaptchaHandle>(null);
  const needsCheck = Boolean(siteKey) && !verified;

  async function verify() {
    if (!needsCheck) return;
    const result = await verifyReportHuman(token ?? "", formKey);
    if (!result.ok) throw result;
    setVerified(true);
  }

  async function upload() {
    if (!photos.length) return [];
    if (uploaded.current?.photos === photos) return uploaded.current.ids;
    const result = await startUploads(photos.map((file) => ({ contentType: file.type, size: file.size })), formKey);
    if (!result.ok) throw result;
    await Promise.all(result.data.uploads.map(async (target, index) => {
      const response = await fetch(target.url, { method: target.method, headers: target.headers, body: photos[index] });
      if (!response.ok) throw "UPLOAD_FAILED";
    }));
    const ids = result.data.uploads.map((target) => target.uploadId);
    uploaded.current = { photos, ids };
    return ids;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "");
    setBusy(true);
    setError("");
    try {
      await verify();
      const uploadIds = await upload();
      const result = await sendReport({
        name: text("nama"), studentId: text("nim"), buildingSlug: text("gedung"),
        category: text("kategori"), description: text("cerita"), uploadIds, consent: data.has("setuju"),
      }, formKey);
      if (!result.ok) throw result;
      setCode(result.data.referenceCode);
    } catch (reason) {
      const failure: Failure = typeof reason === "string" ? { code: reason }
        : reason && typeof reason === "object" && "code" in reason ? reason as Failure : { code: "" };
      if (failure.code === "UPLOAD_EXPIRED") uploaded.current = null;
      // Verifikasi ditolak atau kedaluwarsa: kotaknya dikosongkan supaya dicentang ulang.
      if (failure.code === "HUMAN_REQUIRED" || failure.code === "HUMAN_FAILED") {
        setVerified(false);
        captcha.current?.reset();
      }
      setError(failure.code === "SITE_RATE_LIMITED" || failure.code === "RATE_LIMITED"
        ? limitMessage(failure.code, failure.retryAfter, emergencyContact)
        : messages[failure.code] || fallback);
    } finally {
      setBusy(false);
    }
  }

  if (code) {
    return (
      <div className={styles.report} role="status" tabIndex={-1} ref={reveal}>
        <h2>Laporan terkirim</h2>
        <p>Simpan kode ini untuk menanyakan tindak lanjutnya:</p>
        <p className={styles.reportCode}>{code}</p>
      </div>
    );
  }

  return (
    <form className={styles.report} method="post" onSubmit={submit} aria-label="Pengaduan isu sosial">
      <fieldset className={styles.reportFields} disabled={!ready || busy}>
        <label className={styles.reportField}>
          <span>Nama</span>
          <input type="text" name="nama" placeholder="Nama lengkap" required maxLength={120} autoComplete="name" />
        </label>
        <label className={styles.reportField}>
          <span>NIM</span>
          <input type="text" name="nim" inputMode="numeric" placeholder="Nomor induk mahasiswa" required pattern="\d{8,15}" title="8 sampai 15 angka" />
        </label>
        <label className={styles.reportField}>
          <span>Gedung</span>
          <select name="gedung" defaultValue="" required>
            <option value="">Pilih gedung</option>
            {buildings.map((building) => <option key={building.slug} value={building.slug}>{building.name}</option>)}
          </select>
        </label>
        <label className={styles.reportField}>
          <span>Kategori</span>
          <select name="kategori" defaultValue="" required>
            <option value="">Pilih kategori</option>
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className={`${styles.reportField} ${styles.reportWide}`}>
          <span>Ceritakan isunya</span>
          <textarea name="cerita" rows={5} placeholder="Apa yang terjadi, kapan, dan di mana?" required minLength={20} maxLength={5000} />
        </label>
        <label className={`${styles.reportField} ${styles.reportWide}`}>
          <span>Bukti foto (opsional, maksimal {MAX_PHOTOS})</span>
          <span className={styles.reportUpload}>
            {photos.length ? photos.map((file) => file.name).join(", ") : "Unggah foto, maksimal 10 MB per foto"}
            <input
              type="file" name="bukti" accept={PHOTO_TYPES.join(",")} multiple
              onChange={(event) => {
                const files = [...(event.target.files ?? [])];
                const problem = files.length > MAX_PHOTOS ? `Pilih maksimal ${MAX_PHOTOS} foto.`
                  : files.some((file) => !PHOTO_TYPES.includes(file.type)) ? messages.EVIDENCE_TYPE_UNSUPPORTED
                  : files.some((file) => file.size > MAX_BYTES) ? messages.EVIDENCE_TOO_LARGE : "";
                if (problem) event.target.value = "";
                setPhotos(problem ? [] : files);
                setError(problem ?? "");
              }}
            />
          </span>
        </label>
        <label className={`${styles.reportConsent} ${styles.reportWide}`}>
          <input type="checkbox" name="setuju" required />
          <span>Saya setuju data di atas dibaca Senior Resident aktif untuk menindaklanjuti laporan ini.</span>
        </label>
        {siteKey && (
          <RecaptchaBox
            ref={captcha}
            siteKey={siteKey}
            className={`${styles.reportCaptcha} ${styles.reportWide}`}
            onToken={setToken}
            onError={() => setError(captchaLoadError)}
          />
        )}
        <p className={`${styles.reportError} ${styles.reportWide}`} role="alert">{error}</p>
        <button type="submit" className={`${styles.btn3d} ${styles.btn3dRed} ${styles.reportWide}`} disabled={needsCheck && !token}>
          {busy ? "Mengirim..." : "Kirim laporan"}
        </button>
      </fieldset>
      <noscript>Form ini perlu JavaScript. Hubungi kontak di atas.</noscript>
    </form>
  );
}
