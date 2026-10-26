"use client";

import { useState } from "react";
import ListingPhoto from "./ListingPhoto";
import styles from "@/app/(member)/member.module.css";

// the listing's photos on a dark stage: one at a time, arrows and thumbnails to move between them
// the same photo blurred behind it fills the stage, like a marketplace listing
export default function ListingGallery({ images, title, fallback }) {
  const [index, setIndex] = useState(0);
  const count = images.length;

  if (!count) {
    return (
      <div className={styles.gallery}>
        <p className={styles.galleryEmpty}>{fallback ?? "No photos"}</p>
      </div>
    );
  }

  const image = images[index];
  const go = (step) => setIndex((i) => (i + step + count) % count);

  return (
    <div
      className={styles.gallery}
      role="group"
      aria-roledescription="carousel"
      aria-label={`Photos of ${title}`}
      tabIndex={0}
      onKeyDown={(event) => {
        if (count < 2) return;
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
    >
      <div className={styles.galleryBackdrop} style={{ backgroundImage: `url("${image.src}")` }} aria-hidden="true" />
      <div className={styles.galleryStage}>
        <ListingPhoto src={image.src} alt={image.alt || `${title}, photo ${index + 1} of ${count}`} loading="eager" />
      </div>

      {count > 1 && (
        <>
          <button type="button" className={`${styles.galleryArrow} ${styles.galleryPrev}`} onClick={() => go(-1)} aria-label="Previous photo">
            ‹
          </button>
          <button type="button" className={`${styles.galleryArrow} ${styles.galleryNext}`} onClick={() => go(1)} aria-label="Next photo">
            ›
          </button>
          <p className={styles.galleryCount} aria-live="polite">
            {index + 1} / {count}
          </p>
          <ul className={styles.galleryThumbs}>
            {images.map((thumb, i) => (
              <li key={thumb.src}>
                <button
                  type="button"
                  className={styles.galleryThumb}
                  aria-current={i === index ? "true" : undefined}
                  aria-label={`Photo ${i + 1}`}
                  onClick={() => setIndex(i)}
                >
                  <ListingPhoto src={thumb.src} alt="" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
