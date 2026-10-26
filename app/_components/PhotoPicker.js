"use client";

import { useState } from "react";
import ListingPhoto from "./ListingPhoto";
import form from "./auth.module.css";
import styles from "@/app/(member)/member.module.css";

export const PHOTOS_MAX = 8;
const MAX_SIDE = 1600;

export default function PhotoPicker({ photos, onChange, error, idPrefix }) {
  const [busy, setBusy] = useState(false);
  const inputId = `${idPrefix}-photos`;
  const room = PHOTOS_MAX - photos.length;

  async function add(event) {
    const picked = [...event.target.files].slice(0, room);
    event.target.value = "";
    if (!picked.length) return;
    setBusy(true);
    const added = [];
    for (const file of picked) {
      const small = await shrink(file);
      added.push({ key: `${Date.now()}-${Math.random()}`, file: small, src: URL.createObjectURL(small) });
    }
    setBusy(false);
    onChange([...photos, ...added]);
  }

  function remove(key) {
    const photo = photos.find((p) => p.key === key);
    if (photo?.file) URL.revokeObjectURL(photo.src);
    onChange(photos.filter((p) => p.key !== key));
  }

  return (
    <div className={form.field}>
      <div className={form.labelRow}>
        <label className={form.label} htmlFor={inputId}>
          Photos
        </label>
        <span className={form.hint}>
          {photos.length}/{PHOTOS_MAX}
        </span>
      </div>
      <ul className={styles.photoPicker}>
        {photos.map((photo, i) => (
          <li key={photo.key} className={styles.photoThumb}>
            <ListingPhoto src={photo.src} alt={`Photo ${i + 1}`} />
            {i === 0 && <span className={styles.photoCover}>Cover</span>}
            <button type="button" className={styles.photoRemove} onClick={() => remove(photo.key)} aria-label={`Remove photo ${i + 1}`}>
              ×
            </button>
          </li>
        ))}
        {room > 0 && (
          <li>
            <label htmlFor={inputId} className={styles.photoAdd} aria-busy={busy}>
              <span aria-hidden="true">+</span>
              {busy ? "Adding…" : "Add photos"}
            </label>
          </li>
        )}
      </ul>
      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className={form.srOnly}
        onChange={add}
        disabled={busy || room <= 0}
        aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
      />
      <p id={`${inputId}-hint`} className={form.hint}>
        The first photo is the cover. JPEG, PNG, WebP or GIF.
      </p>
      {error && (
        <p id={`${inputId}-error`} className={form.error}>
          {error}
        </p>
      )}
    </div>
  );
}

async function shrink(file) {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}
