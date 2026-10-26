"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import styles from "@/app/(member)/member.module.css";

export default function ListingPopup({ titleId, children }) {
  const router = useRouter();
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    return () => element.open && element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.listingDialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        router.back();
      }}
      onClick={(event) => event.target === event.currentTarget && router.back()}
    >
      <button type="button" className={styles.listingClose} onClick={() => router.back()} aria-label="Close">
        ×
      </button>
      {children}
    </dialog>
  );
}
