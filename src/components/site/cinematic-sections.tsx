import Image from "next/image";
import type { CSSProperties } from "react";
import { photoFit } from "@/features/site-content/photo-helpers";
import type { Photo } from "@/features/site-content/story";
import styles from "./cinematic.module.css";
import { PinStage } from "./pin-stage";

const vars = (values: Record<string, string | number>) => values as CSSProperties;
const pad = (value: number) => String(value).padStart(2, "0");

// Foto saling memudar sepanjang guliran, dengan gerakan kamera yang berganti arah.
export function AerialStory({ aerial = [] }: { aerial?: readonly Photo[] }) {
  const total = aerial.length;
  if (total === 0) return null;
  return (
    <section
      className={`${styles.pin} ${styles.story}`}
      style={vars({ "--n": total, "--m": Math.max(1, total - 1) })}
      id="tur-foto"
      aria-label="Menjelajahi kawasan asrama dari udara"
    >
      <PinStage steps={total} />
      <div className={`${styles.stage} ${styles.storyStage}`}>
        {aerial.map((item, index) => (
          <div key={`${item.src}-${index}`} className={`${styles.seg} ${styles.slide}`} data-p={index} style={vars({ "--i": index, "--dir": index % 2 ? -1 : 1 })}>
            <div className={styles.slideVisual} data-parallax>
              <div className={styles.slideImg} data-fit={photoFit(item)}>
                <Image unoptimized className={styles.photo} src={item.src} alt={item.alt} fill sizes="100vw" style={{ objectPosition: item.focus }} />
                <div className={styles.scrim} />
                {photoFit(item) && (
                  <Image unoptimized className={styles.whole} src={item.src} alt="" aria-hidden="true" width={item.width} height={item.height}
                    style={vars({ "--pw": `${item.width}px`, "--ar": item.width! / item.height! })} />
                )}
              </div>
            </div>
            <div className={styles.caption}>
              <span className={styles.kicker}>{pad(index + 1)}</span>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </div>
          </div>
        ))}
        <div className={styles.storyProgress} aria-hidden="true"><span data-p /></div>
        <p className={styles.counter} data-idx aria-hidden="true" />
      </div>
    </section>
  );
}

// Bab "Dari dekat": foto tingkat mata bergeser ke samping mengikuti scroll vertikal, dengan kedalaman berbeda di tiap foto.
export function CloseUps({ closeUps = [] }: { closeUps?: readonly Photo[] }) {
  if (!closeUps.length) return null;
  const depth = [0.022, 0.034, 0.046, 0.028];
  return (
    <section className={`${styles.pin} ${styles.close}`} data-tone="light" aria-labelledby="dekat-judul">
      <PinStage />
      <div className={`${styles.stage} ${styles.closeStage}`}>
        <div className={styles.track} data-track data-p>
          <div className={styles.closeIntro}>
            <span className={styles.kickerDark}>Dari dekat</span>
            <h2 id="dekat-judul">Jalan-jalan di sekitar asrama</h2>
            <p>Susuri jalan di antara gedung, temukan pohon berbunga, lalu lihat senja dari lantai atas.</p>
          </div>
          {closeUps.map((item, index) => (
            <figure key={`${item.src}-${index}`} className={styles.card} data-parallax style={vars({ "--f": depth[index % depth.length] })}>
              <Image unoptimized data-p className={styles.cardImg} src={item.src} alt={item.alt} fill sizes="(max-width: 48rem) 70vw, 25rem" style={{ objectPosition: item.focus }} />
              <figcaption>
                <span>{pad(index + 1)}</span>
                {item.title}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
