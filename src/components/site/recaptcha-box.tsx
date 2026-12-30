"use client";

import Script from "next/script";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

type Grecaptcha = {
  ready(callback: () => void): void;
  render(element: HTMLElement, options: Record<string, unknown>): number;
  reset(widgetId?: number): void;
};

export type RecaptchaHandle = { reset(): void };

const grecaptcha = () => (window as Window & { grecaptcha?: Grecaptcha }).grecaptcha;

// Widget reCAPTCHA v2 (checkbox). Tokennya selalu diperiksa ulang di server.
export function RecaptchaBox({ siteKey, onToken, onError, className, ref }: {
  siteKey: string;
  onToken: (token: string | null) => void;
  onError: () => void;
  className?: string;
  ref?: Ref<RecaptchaHandle>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  // Widget dibuat sekali, jadi pemanggilnya dibaca lewat ref supaya selalu versi terbaru.
  const handlers = useRef({ onToken, onError });
  useEffect(() => { handlers.current = { onToken, onError }; });

  useImperativeHandle(ref, () => ({
    reset() {
      if (widget.current !== null) grecaptcha()?.reset(widget.current);
      handlers.current.onToken(null);
    },
  }), []);

  useEffect(() => {
    const api = grecaptcha();
    if (!loaded || !api) return;
    api.ready(() => {
      if (!box.current || widget.current !== null) return;
      widget.current = api.render(box.current, {
        sitekey: siteKey,
        callback: (token: string) => handlers.current.onToken(token),
        "expired-callback": () => handlers.current.onToken(null),
        "error-callback": () => { handlers.current.onToken(null); handlers.current.onError(); },
      });
    });
  }, [loaded, siteKey]);

  return (
    <>
      <div ref={box} className={className} />
      <Script src="https://www.google.com/recaptcha/api.js?render=explicit&hl=id" strategy="afterInteractive" onReady={() => setLoaded(true)} onError={() => handlers.current.onError()} />
    </>
  );
}
