"use client";

import styles from "@/app/(member)/member.module.css";

export default function Modal({ ref, title, titleId, small = false, onClose, children }) {
  return (
    <dialog
      ref={ref}
      className={`${styles.dialog} ${small ? styles.dialogSmall : ""}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <div className={styles.dialogBody}>
        <div className={styles.dialogHeader}>
          <h2 id={titleId} className={styles.dialogTitle}>
            {title}
          </h2>
          <button type="button" className={styles.dialogClose} onClick={() => ref.current.close()} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
