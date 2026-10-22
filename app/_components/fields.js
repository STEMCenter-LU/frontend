"use client";

import { useState } from "react";
import styles from "./auth.module.css";

const PASSWORD_MIN = 15;

export function Field({ label, name, error, aside, children, ...inputProps }) {
  const id = `field-${name}`;
  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
        {aside}
      </div>
      {children ?? (
        <input
          id={id}
          name={name}
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...inputProps}
        />
      )}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

// show/hide toggle, plus a length meter when choosing a new password (NIST: length is what matters)
export function PasswordField({ label = "Password", name = "password", error, aside, isNew = false }) {
  const [visible, setVisible] = useState(false);
  const [length, setLength] = useState(0);
  const id = `field-${name}`;
  const describedBy = [isNew && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <Field label={label} name={name} error={error} aside={aside}>
      <div className={styles.passwordWrap}>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          className={styles.input}
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? PASSWORD_MIN : undefined}
          maxLength={128}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={isNew ? (e) => setLength(e.target.value.length) : undefined}
        />
        <button
          type="button"
          className={styles.reveal}
          onClick={() => setVisible((v) => !v)}
          aria-controls={id}
          aria-pressed={visible}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {isNew && (
        <>
          <div className={styles.meter} aria-hidden="true">
            <div className={styles.meterTrack}>
              {Array.from({ length: PASSWORD_MIN }, (_, i) => (
                <span key={i} className={`${styles.meterSeg} ${i < length ? styles.meterSegOn : ""}`} />
              ))}
            </div>
            <span className={`${styles.meterReadout} ${length >= PASSWORD_MIN ? styles.meterDone : ""}`}>
              {Math.min(length, 99)}/{PASSWORD_MIN}
            </span>
          </div>
          <p id={`${id}-hint`} className={styles.hint}>
            At least {PASSWORD_MIN} characters. A short phrase like &ldquo;violet kettle under glass&rdquo; is
            easier to remember than symbols.
          </p>
        </>
      )}
    </Field>
  );
}

export function SubmitButton({ pending, children, pendingLabel = "Working" }) {
  return (
    <button type="submit" className={styles.button} disabled={pending}>
      <span>{pending ? `${pendingLabel}…` : children}</span>
      <span className={styles.buttonArrow} aria-hidden="true">
        →
      </span>
    </button>
  );
}

export function Notice({ tone = "info", children }) {
  const toneClass = tone === "error" ? styles.noticeError : tone === "success" ? styles.noticeSuccess : "";
  return (
    <div className={`${styles.notice} ${toneClass}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}
