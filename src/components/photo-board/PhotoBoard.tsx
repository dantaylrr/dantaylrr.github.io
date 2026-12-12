"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { Photo } from "@/content/places";
import styles from "./PhotoBoard.module.css";

const COLUMN_LAYOUTS = [2, 3, 4] as const;
// Gap between photos as a fraction of column width (approximate; only used to
// decide which column is shortest).
const GAP_RATIO = 0.08;

/** Shortest-column masonry: deal photos in order into the currently shortest
 *  column (leftmost wins ties), keeping each photo's original index for the lightbox. */
function distribute(photos: Photo[], count: number) {
  const columns = Array.from({ length: count }, () => [] as { photo: Photo; index: number }[]);
  const heights = new Array<number>(count).fill(0);
  photos.forEach((photo, index) => {
    let target = 0;
    for (let c = 1; c < count; c++) if (heights[c] < heights[target] - 1e-9) target = c;
    columns[target].push({ photo, index });
    heights[target] += photo.ratio + GAP_RATIO;
  });
  return columns;
}

export function PhotoBoard({ photos, placeName }: { photos: Photo[]; placeName: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") setActiveIndex((activeIndex + 1) % photos.length);
      if (event.key === "ArrowLeft") setActiveIndex((activeIndex - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, photos.length]);

  const activePhoto = activeIndex === null ? null : photos[activeIndex];

  return (
    <>
      {/* A clean, minimalist gallery: tidy masonry columns, upright, evenly
          spaced. Photos are dealt left-to-right into whichever column is
          currently shortest, so they read across the page (01, 02, 03 ...)
          and column bottoms end within one photo of each other. The 2/3/4
          column layouts are all rendered (deterministic from the data, so no
          hydration mismatch or post-load reflow) and CSS shows the one that
          fits the screen. Hidden lazy images are never fetched. */}
      <section className={styles.wall} aria-label={`Photographs from ${placeName}`}>
        {COLUMN_LAYOUTS.map((count) => (
          <div key={count} className={`${styles.layout} ${styles[`cols${count}`]}`}>
            {distribute(photos, count).map((column, columnIndex) => (
              <div key={columnIndex} className={styles.column}>
                {column.map(({ photo, index }) => (
                  <button
                    type="button"
                    key={photo.id}
                    className={styles.photo}
                    onClick={() => setActiveIndex(index)}
                    aria-label={`View photograph from ${placeName}`}
                  >
                    {/* Natural-size image so portrait/landscape are preserved (no crop).
                        width/height carry the real ratio so the browser reserves the
                        box up front (no layout shift). First few are eager. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.src}
                      alt={placeName}
                      width={1000}
                      height={Math.round(1000 * photo.ratio)}
                      loading={index < count ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : undefined}
                      decoding="async"
                    />
                  </button>
                ))}
              </div>
            ))}
          </div>
        ))}
      </section>

      {activePhoto && activeIndex !== null && (
        <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={`Photograph from ${placeName}`}>
          <button className={styles.backdrop} onClick={() => setActiveIndex(null)} aria-label="Close photo" />
          <figure className={styles.viewer}>
            <button className={styles.close} type="button" onClick={() => setActiveIndex(null)} aria-label="Close photo">×</button>
            <div className={styles.fullImage}>
              <Image src={activePhoto.src} alt={placeName} fill sizes="95vw" priority />
            </div>
            <figcaption>
              <span>{activeIndex + 1} / {photos.length}</span>
            </figcaption>
            <button
              className={`${styles.arrow} ${styles.previous}`}
              type="button"
              onClick={() => setActiveIndex((activeIndex - 1 + photos.length) % photos.length)}
              aria-label="Previous photo"
            >←</button>
            <button
              className={`${styles.arrow} ${styles.next}`}
              type="button"
              onClick={() => setActiveIndex((activeIndex + 1) % photos.length)}
              aria-label="Next photo"
            >→</button>
          </figure>
        </div>
      )}
    </>
  );
}
