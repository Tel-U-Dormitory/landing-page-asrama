"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { completeUpload, resumeUpload, sendReport, startUploads, verifyReportHuman } from "@/features/reports/actions";
import { RecaptchaBox, type RecaptchaHandle } from "./recaptcha-box";
import { EmergencyContact } from "./emergency-contact";
import { FormIcon } from "./form-icon";
import { EVIDENCE_ACCEPT, isVideo, prepareEvidence, validateEvidence } from "@/features/reports/evidence";
import { startUploadBatch, uploadEvidence, type UploadState } from "@/features/reports/evidence-upload";
import styles from "./site.module.css";

const categories = [
  ["BULLYING", "Perundungan (bullying)"],
  ["VIOLENCE", "Kekerasan"],
  ["SEXUAL_HARASSMENT", "Pelecehan seksual"],
  ["DISCRIMINATION", "Diskriminasi"],
] as const;

const messages: Record<string, string> = {
  INVALID_REPORT: "Ada isian yang belum pas. Periksa lagi, ya.",
  UNAUTHORIZED: "Laporan belum bisa dikirim. Isianmu masih ada; coba lagi nanti, atau hubungi kontak di atas.",
  UPLOAD_EXPIRED: "Sesi unggahan kedaluwarsa. Tekan Unggah ulang pada bukti, lalu kirim lagi. Isianmu masih ada.",
  UPLOAD_INCOMPLETE: "Video belum lengkap. Tekan Lanjutkan unggahan, ya.",
  IDEMPOTENCY_CONFLICT: "Laporan sebelumnya sudah tersimpan. Muat ulang halaman untuk membuat laporan baru.",
  EVIDENCE_TOO_LARGE: "Foto maksimal 10 MB setelah diproses; video maksimal 100 MB dan 5 menit.",
  EVIDENCE_TYPE_UNSUPPORTED: "Bukti belum bisa diterima. Pakai foto JPEG, PNG, WebP atau video MP4, MOV yang bersih dari metadata lokasi.",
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
type EvidenceItem = { id: string; name: string; video: boolean; size: number; percent: number;
  status: "ready" | "preparing" | "uploading" | "checking" | "done" | "failed"; error?: string; retryable?: boolean; restart?: boolean };
const statusText = { ready: "Siap diunggah", preparing: "Menyiapkan berkas...", uploading: "Mengunggah", checking: "Memeriksa video...", done: "Selesai", failed: "Unggahan terhenti" };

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
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const sources = useRef(new Map<string, { file: File; state?: UploadState }>());
  const working = useRef(false);
  function patch(id: string, value: Partial<EvidenceItem>) {
    setEvidence((items) => items.map((item) => item.id === id ? { ...item, ...value } : item));
  }
  function choose(files: File[], replace?: string) {
    const remaining = evidence.filter((item) => item.id !== replace);
    const allFiles = remaining.map((item) => sources.current.get(item.id)!.file).concat(files);
    const problem = validateEvidence(allFiles);
    if (problem) { setError(problem); return; }
    if (replace) sources.current.delete(replace);
    const added = files.map((file) => {
      const id = crypto.randomUUID(); sources.current.set(id, { file });
      return { id, name: file.name, video: isVideo(file), size: file.size, percent: 0, status: "ready" as const };
    });
    setEvidence([...remaining, ...added]); setError("");
  }
  function failureMessage(reason: unknown) {
    if (reason instanceof Error) return reason.message;
    const failure = reason && typeof reason === "object" && "code" in reason ? reason as Failure : { code: "" };
    return failure.code === "SITE_RATE_LIMITED" || failure.code === "RATE_LIMITED"
      ? limitMessage(failure.code, failure.retryAfter, emergencyContact) : messages[failure.code] || fallback;
  }
  function handleFailure(reason: unknown) {
    const failure = reason && typeof reason === "object" && "code" in reason ? reason as Failure : { code: "" };
    if (failure.code === "HUMAN_REQUIRED" || failure.code === "HUMAN_FAILED") {
      verifiedRef.current = false; setVerified(false); setToken(null); captcha.current?.reset();
    }
    setError(failureMessage(reason));
  }
  // Token dicentang pelapor, lalu ditukar sekali dengan cookie untuk isian ini.
  const [token, setToken] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const verifiedRef = useRef(false);
  const captcha = useRef<RecaptchaHandle>(null);
  const needsCheck = Boolean(siteKey) && !verified;

  async function verify() {
    if (!siteKey || verifiedRef.current) return;
    const result = await verifyReportHuman(token ?? "", formKey);
    if (!result.ok) throw result;
    verifiedRef.current = true; setVerified(true);
  }

  async function prepareOne(id: string) {
    const source = sources.current.get(id)!;
    if (source.state) return;
    try {
      patch(id, { status: "preparing", error: undefined });
      const blob = await prepareEvidence(source.file);
      source.state = { blob };
      patch(id, { size: blob.size });
    } catch (reason) {
      patch(id, { status: "failed", error: failureMessage(reason), retryable: false, restart: false });
      throw reason;
    }
  }

  async function uploadOne(id: string): Promise<string> {
    const source = sources.current.get(id)!;
    if (source.state?.done && source.state.target) return source.state.target.uploadId;
    try {
      await prepareOne(id);
      await verify();
      const uploadId = await uploadEvidence(source.state!, {
        start: async (blob) => {
          const result = await startUploads([{ contentType: blob.type, size: blob.size }], formKey);
          if (!result.ok) throw result;
          const target = result.data.uploads?.[0];
          if (!target || (isVideo(source.file) ? target.mode !== "MULTIPART" : target.mode !== "SINGLE")) throw new Error("Sesi unggah tidak sesuai. Coba lagi nanti.");
          return target;
        },
        parts: async (uploadId) => {
          const result = await resumeUpload(uploadId, formKey);
          if (!result.ok) throw result;
          return result.data.parts;
        },
        complete: async (uploadId) => {
          const result = await completeUpload(uploadId, formKey);
          if (!result.ok) throw result;
          if (result.data.completed !== true) throw new Error("Video belum selesai diperiksa. Tekan Lanjutkan unggahan.");
        },
      }, ({ percent, phase }) => patch(id, { percent, status: phase, error: undefined, restart: false }));
      return uploadId;
    } catch (reason) {
      const expired = Boolean(reason && typeof reason === "object" && "code" in reason && reason.code === "UPLOAD_EXPIRED");
      if (expired && source.state) { source.state.target = undefined; source.state.done = false; source.state.fresh = false; }
      patch(id, { status: "failed", error: failureMessage(reason), retryable: Boolean(source.state), restart: expired });
      throw reason;
    }
  }
  async function resume(id: string) {
    if (working.current) return;
    working.current = true; setBusy(true); setError("");
    try { await uploadOne(id); } catch (reason) { handleFailure(reason); }
    finally { working.current = false; setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working.current) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "");
    working.current = true; setBusy(true); setError("");
    try {
      // Kompresi/penyiapan berkas berurutan agar tidak menumpuk bitmap di memori HP.
      for (const item of evidence) await prepareOne(item.id);
      await verify();
      if (evidence.length) {
        await startUploadBatch(
          evidence.map((item) => ({ video: item.video, state: sources.current.get(item.id)!.state! })),
          async (files) => {
            const result = await startUploads(files, formKey);
            if (!result.ok) throw result;
            return result.data.uploads ?? [];
          },
        );
      }
      const uploadIds: string[] = [];
      for (const item of evidence) uploadIds.push(await uploadOne(item.id));
      const result = await sendReport({
        name: text("nama"), studentId: text("nim"), buildingSlug: text("gedung"),
        category: text("kategori"), description: text("cerita"), uploadIds, consent: data.has("setuju"),
      }, formKey);
      if (!result.ok) {
        if (result.code === "UPLOAD_EXPIRED") {
          for (const item of evidence) {
            const state = sources.current.get(item.id)?.state;
            if (state) { state.done = false; state.target = undefined; state.fresh = false; }
            patch(item.id, { status: "failed", restart: true, retryable: Boolean(state), percent: 0, error: messages.UPLOAD_EXPIRED });
          }
        }
        throw result;
      }
      setCode(result.data.referenceCode);
    } catch (reason) { handleFailure(reason); }
    finally { working.current = false; setBusy(false); }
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
        <div className={styles.reportWide}>
          <label className={styles.reportField}>
            <span>Bukti foto atau video (opsional)</span>
            <span className={styles.reportUpload}>
              <FormIcon name="upload" />
              <span>{evidence.length ? `${evidence.length} berkas dipilih. Tambah bukti` : "Pilih foto atau video bukti"}</span>
              <span className={styles.uploadDetail}>Maksimal 5 berkas, termasuk paling banyak 1 video.</span>
              <input type="file" name="bukti" accept={EVIDENCE_ACCEPT} multiple aria-describedby="bukti-aturan"
                onChange={(event) => { const files = [...(event.target.files ?? [])]; if (files.length) choose(files); event.target.value = ""; }} />
            </span>
          </label>
          <p id="bukti-aturan" className={styles.fieldHint}>Foto JPEG, PNG, WebP: masukan maksimal 25 MB, hasil maksimal 10 MB. Foto diperkecil otomatis bila memungkinkan. Video MP4, MOV: maksimal 100 MB dan 5 menit.</p>
          {evidence.length > 0 && <ul className={styles.evidenceList} aria-label="Bukti yang dipilih">
            {evidence.map((item) => <li key={item.id}>
              <div className={styles.evidenceHeading}>
                <strong>{item.name}</strong>
                <span>{item.video ? "Video" : "Foto"} · {(item.size / 1024 / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB</span>
              </div>
              <p role="status">{statusText[item.status]}{["uploading", "checking", "done", "failed"].includes(item.status) ? ` · ${item.percent}%` : ""}</p>
              {["uploading", "checking", "done", "failed"].includes(item.status) && <progress value={item.percent} max={100} aria-label={`Progres ${item.name}`} />}
              {item.error && <p className={styles.fieldError}>{item.error}</p>}
              <div className={styles.evidenceActions}>
                {item.status === "failed" && item.retryable && <button type="button" onClick={() => resume(item.id)}>{item.restart ? "Unggah ulang" : "Lanjutkan unggahan"}</button>}
                <label className={styles.evidenceReplace}>Ganti<span className={styles.visuallyHidden}> {item.name}</span>
                  <input type="file" accept={EVIDENCE_ACCEPT} onChange={(event) => { const file = event.target.files?.[0]; if (file) choose([file], item.id); event.target.value = ""; }} />
                </label>
                <button type="button" onClick={() => { sources.current.delete(item.id); setEvidence((items) => items.filter(({ id }) => id !== item.id)); setError(""); }}>Hapus<span className={styles.visuallyHidden}> {item.name}</span></button>
              </div>
            </li>)}
          </ul>}
        </div>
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
        {error && <div className={styles.reportWide}><EmergencyContact contact={emergencyContact} /></div>}
        <button type="submit" className={`${styles.btn3d} ${styles.btn3dRed} ${styles.reportWide}`} disabled={needsCheck && !token}>
          {busy ? "Mengirim..." : "Kirim laporan"}
        </button>
      </fieldset>
      <noscript>Form ini perlu JavaScript. Hubungi kontak di atas.</noscript>
    </form>
  );
}
