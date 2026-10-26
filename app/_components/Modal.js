"use client";

import styles from "@/app/(member)/member.module.css";

// a native <dialog> with a title and a close button; the caller opens it with ref.current.showModal()
// small => the narrow size, for confirmations
export default function Modal({ ref, title, titleId, small = false, onClose, children }) {
  return (
    <dialog
      ref={ref}
      className={`${styles.dialog} ${small ? styles.dialogSmall : ""}`}
      aria-labelledby={titleId}
      onClose={onClose}
      // click on the backdrop (the dialog element itself, outside its content) closes it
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
