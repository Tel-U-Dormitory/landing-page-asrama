"use client";

import Image from "next/image";
import { useState } from "react";
import type { ActivityMediaItemDto } from "@/features/public-content/phase6-contracts";
import styles from "./content.module.css";

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function trustedYouTubeEmbedUrl(youtubeId: string): string | null {
  if (!YOUTUBE_ID_RE.test(youtubeId)) return null;
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`;
}

function YouTubeClickToLoad({
  youtubeId,
  title,
  caption,
}: {
  youtubeId: string;
  title: string | null;
  caption: string | null;
}) {
  const [loaded, setLoaded] = useState(false);
  const embedUrl = trustedYouTubeEmbedUrl(youtubeId);
  if (!embedUrl) return null;
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
  const label = title?.trim() || "Video kegiatan YouTube";

  return (
    <figure className={styles.media}>
      <div style={{ position: "relative", aspectRatio: "16 / 9", background: "#111", borderRadius: "0.75rem", overflow: "hidden" }}>
        {loaded ? (
          <iframe
            src={embedUrl}
            title={label}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            aria-label={`Muat video YouTube: ${label}`}
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              background: "linear-gradient(135deg, #1f2937, #111827)",
              color: "#fff",
              border: 0,
              cursor: "pointer",
              padding: "1.5rem",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "1.125rem", fontWeight: 600 }}>▶ {label}</span>
            <span style={{ fontSize: "0.875rem", opacity: 0.8 }}>
              Klik untuk memuat pemutar YouTube (youtube-nocookie.com)
            </span>
          </button>
        )}
      </div>
      <figcaption style={{ marginTop: "0.5rem", fontSize: "0.875rem", display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <span>{caption || title || "Dokumentasi video"}</span>
        <a href={watchUrl} target="_blank" rel="noopener noreferrer">
          Buka di YouTube ↗
        </a>
      </figcaption>
    </figure>
  );
}

function UploadedRangeVideo({
  url,
  contentType,
  title,
  caption,
  posterUrl,
}: {
  url: string;
  contentType: string;
  title: string | null;
  caption: string | null;
  posterUrl?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={styles.media}>
      {failed ? (
        <p className={styles.notice} role="status">
          Video tidak dapat diputar di browser ini atau sedang tidak tersedia.
        </p>
      ) : (
        <video
          controls
          playsInline
          preload="metadata"
          poster={posterUrl}
          onError={() => setFailed(true)}
          style={{ width: "100%", borderRadius: "0.75rem", background: "#000" }}
        >
          <source src={url} type={contentType} />
          Browser Anda tidak mendukung pemutar video HTML5.
        </video>
      )}
      {(title || caption) && (
        <figcaption style={{ marginTop: "0.5rem", fontSize: "0.875rem" }}>
          {title && <strong>{title}</strong>}
          {title && caption ? " — " : ""}
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function ActivityMediaGallery({ media }: { media?: readonly ActivityMediaItemDto[] }) {
  if (!media?.length) return null;
  return (
    <div style={{ display: "grid", gap: "1.5rem", marginTop: "1.5rem" }}>
      {media.map((item) => {
        if (item.kind === "IMAGE") {
          return (
            <figure key={`img-${item.sortOrder}-${item.image.url}`} className={styles.media} data-parallax>
              <Image
                unoptimized
                src={item.image.url}
                alt={item.image.alt}
                width={item.image.width}
                height={item.image.height}
              />
              {item.caption && <figcaption style={{ marginTop: "0.5rem", fontSize: "0.875rem" }}>{item.caption}</figcaption>}
            </figure>
          );
        }
        if (item.kind === "YOUTUBE_VIDEO") {
          return (
            <YouTubeClickToLoad
              key={`yt-${item.sortOrder}-${item.youtubeId}`}
              youtubeId={item.youtubeId}
              title={item.title}
              caption={item.caption}
            />
          );
        }
        if (item.kind === "UPLOADED_VIDEO") {
          if (item.playback.method !== "HTTP_RANGE") {
            return (
              <p key={`vid-${item.sortOrder}`} className={styles.notice}>
                Metode pemutaran video ({item.playback.method}) belum diaktifkan.
              </p>
            );
          }
          return (
            <UploadedRangeVideo
              key={`vid-${item.sortOrder}-${item.playback.url}`}
              url={item.playback.url}
              contentType={item.playback.contentType}
              title={item.title}
              caption={item.caption}
              posterUrl={item.poster?.url}
            />
          );
        }
        return null;
      })}
    </div>
  );
}
