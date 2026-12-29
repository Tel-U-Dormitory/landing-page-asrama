"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { sendAspiration, verifyAspirationHuman } from "@/features/aspirations/actions";
import { invalidFields } from "@/features/aspirations/api";
import { RecaptchaBox, type RecaptchaHandle } from "./recaptcha-box";
import styles from "./site.module.css";

const messages: Record<string, string> = {
  INVALID_ASPIRATION: "Ada isian yang belum pas. Periksa bagian yang ditandai, ya.",
  UNAUTHORIZED: "Aspirasi belum bisa dikirim. Isianmu masih ada; coba lagi nanti.",
  METHOD_NOT_ALLOWED: "Pengiriman belum bisa diproses. Isianmu masih ada; coba lagi nanti.",
  IDEMPOTENCY_CONFLICT: "Kunci kiriman ini sudah dipakai untuk isi yang berbeda. Isianmu masih ada; salin dulu sebelum memuat ulang halaman.",
  ASPIRATIONS_UNAVAILABLE: "Aspirasi belum terkirim. Isianmu masih ada; coba lagi sebentar.",
  CAPTCHA_LOAD: "Kotak verifikasi gagal dimuat. Periksa koneksi lalu muat ulang halaman. Salin isianmu dulu, ya.",
  HUMAN_REQUIRED: "Verifikasinya kedaluwarsa. Centang lagi kotak \"Saya bukan robot\", lalu kirim.",
  HUMAN_FAILED: "Verifikasi belum berhasil. Centang lagi kotak \"Saya bukan robot\", lalu kirim.",
};
const fieldMessages: Record<string, string> = {
  category: "Pilih jenis aspirasi.", buildingSlug: "Pilih tujuan aspirasi yang tersedia.", body: "Tulis 10 sampai 2000 karakter setelah spasi di awal dan akhir dihapus.",
};
type Failure = { code: string; fields?: readonly string[]; retryAfter?: number };
const focus = (node: HTMLElement | null) => node?.focus();

export function AspirationForm({ buildings, initialFormKey, siteKey }: {
  buildings: readonly { slug: string; name: string }[]; initialFormKey: string; siteKey: string | null;
}) {
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [formKey, setFormKey] = useState(initialFormKey);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<readonly string[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const captcha = useRef<RecaptchaHandle>(null);
  const sending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const errorBox = useRef<HTMLParagraphElement>(null);

  function showFailure(failure: Failure) {
    setFields(failure.fields ?? []);
    if (["HUMAN_REQUIRED", "HUMAN_FAILED"].includes(failure.code)) {
      setVerified(false); setToken(null); captcha.current?.reset();
    }
    setError(["SITE_RATE_LIMITED", "RATE_LIMITED"].includes(failure.code)
      ? `Terlalu banyak kiriman. Isianmu masih ada; coba lagi sekitar ${Math.max(1, Math.ceil((failure.retryAfter ?? 60) / 60))} menit lagi.`
      : messages[failure.code] ?? messages.ASPIRATIONS_UNAVAILABLE);
    // Tunggu pesan dan aria-invalid terpasang sebelum memindah fokus.
    requestAnimationFrame(() => {
      const field = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      (field ?? errorBox.current)?.focus();
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const data = new FormData(event.currentTarget);
    const input = { category: String(data.get("category") ?? ""), buildingSlug: String(data.get("buildingSlug") ?? "") || null, body };
    const invalid = invalidFields(input);
    if (invalid.length) { showFailure({ code: "INVALID_ASPIRATION", fields: invalid }); return; }
    sending.current = true; setBusy(true); setError(""); setFields([]);
    try {
      if (siteKey && !verified) {
        const result = await verifyAspirationHuman(token ?? "", formKey);
        if (!result.ok) throw result;
        setVerified(true);
      }
      const result = await sendAspiration(input, formKey);
      if (!result.ok) throw result;
      setSent(true);
    } catch (reason) {
      showFailure(reason && typeof reason === "object" && "code" in reason ? reason as Failure : { code: "ASPIRATIONS_UNAVAILABLE" });
    } finally { sending.current = false; setBusy(false); }
  }

  if (sent) return <section className={styles.report} role="status" tabIndex={-1} ref={focus}>
    <h2>Aspirasi terkirim</h2>
    <p>Terima kasih sudah berbagi untuk asrama.</p>
    <button className={`${styles.btn3d} ${styles.btn3dRed}`} type="button" onClick={() => {
      setFormKey(crypto.randomUUID()); setBody(""); setToken(null); setVerified(false); setSent(false);
      requestAnimationFrame(() => form.current?.querySelector<HTMLSelectElement>("select")?.focus());
    }}>Kirim aspirasi lain</button>
  </section>;

  function fieldError(name: string) {
    return fields.includes(name) ? <span id={`${name}-error`} className={styles.fieldError}>{fieldMessages[name]}</span> : null;
  }
  return <form ref={form} className={styles.report} method="post" onSubmit={submit} aria-label="Kotak aspirasi">
    <fieldset className={styles.reportFields} disabled={!ready || busy}>
      <label className={styles.reportField}>
        <span>Jenis aspirasi</span>
        <select name="category" defaultValue="" required aria-invalid={fields.includes("category")} aria-describedby={fields.includes("category") ? "category-error" : undefined}>
          <option value="">Pilih jenis aspirasi</option>
          {[["SARAN", "Saran"], ["KRITIK", "Kritik"], ["APRESIASI", "Apresiasi"], ["KELUHAN", "Keluhan"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {fieldError("category")}
      </label>
      <label className={styles.reportField}>
        <span>Tujuan aspirasi</span>
        <select name="buildingSlug" defaultValue="" aria-invalid={fields.includes("buildingSlug")} aria-describedby={fields.includes("buildingSlug") ? "buildingSlug-error" : undefined}>
          <option value="">Seluruh asrama</option>
          {buildings.map((building) => <option key={building.slug} value={building.slug}>{building.name}</option>)}
        </select>
        {fieldError("buildingSlug")}
      </label>
      <label className={`${styles.reportField} ${styles.reportWide}`}>
        <span>Isi aspirasi</span>
        <textarea name="body" value={body} onChange={(event) => setBody(event.target.value)} rows={7} required minLength={10} maxLength={2000}
          placeholder="Apa yang ingin kamu sampaikan untuk asrama?" aria-invalid={fields.includes("body")} aria-describedby={`body-hint body-count${fields.includes("body") ? " body-error" : ""}`} />
        <span id="body-hint" className={styles.fieldHint}>10 sampai 2000 karakter. Hindari nama, NIM, atau identitas lain.</span>
        <span id="body-count" className={styles.characterCount}>{body.trim().length} / 2000 karakter</span>
        {fieldError("body")}
      </label>
      {siteKey && <RecaptchaBox ref={captcha} siteKey={siteKey} className={`${styles.reportCaptcha} ${styles.reportWide}`} onToken={setToken}
        onError={() => showFailure({ code: "CAPTCHA_LOAD" })} />}
      <p ref={errorBox} tabIndex={-1} className={`${styles.reportError} ${styles.reportWide}`} role="alert">{error}</p>
      <button className={`${styles.btn3d} ${styles.btn3dRed} ${styles.reportWide}`} type="submit" disabled={Boolean(siteKey) && !verified && !token}>
        {busy ? "Mengirim..." : "Kirim aspirasi"}
      </button>
    </fieldset>
    <noscript>Aktifkan JavaScript untuk mengirim aspirasi.</noscript>
  </form>;
}
