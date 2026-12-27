"use client";

import { useState } from "react";
import { RecaptchaBox } from "./recaptcha-box";
import styles from "./site.module.css";

const failedMessage = "Verifikasi belum berhasil. Centang kotaknya sekali lagi.";
const loadError = "Kotak verifikasi gagal dimuat. Periksa koneksi, lalu muat ulang halaman.";

// Gerbang halaman. Token dikirim lewat form biasa (textarea bawaan Google) dan diperiksa di server.
export function HumanCheck({ siteKey, next, failed }: { siteKey: string; next: string; failed: boolean }) {
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState(failed ? failedMessage : "");

  return (
    <form className={styles.verify} method="post" action="/verifikasi/kirim">
      <h2>Pastikan kamu bukan robot</h2>
      <p>Centang kotak di bawah, lalu lanjutkan. Kamu tidak akan ditanya lagi selama 24 jam.</p>
      <input type="hidden" name="next" value={next} />
      <RecaptchaBox
        siteKey={siteKey}
        className={styles.verifyWidget}
        onToken={(token) => { setChecked(Boolean(token)); if (token) setError(""); }}
        onError={() => setError(loadError)}
      />
      <p className={styles.reportError} role="alert">{error}</p>
      <button type="submit" className={`${styles.btn3d} ${styles.btn3dRed}`} disabled={!checked}>Lanjutkan</button>
      <noscript>Verifikasi perlu JavaScript. Nyalakan JavaScript, lalu muat ulang halaman.</noscript>
    </form>
  );
}
