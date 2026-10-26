"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import styles from "@/app/(member)/member.module.css";

// a listing opened from the marketplace: shown over it while the address bar has the listing's own link;
// closing (×, Escape, the backdrop) goes back, so Back and Forward close and reopen it
export default function ListingPopup({ titleId, children }) {
  const router = useRouter();
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    // a page change that unmounts the pop-up (Back) shouldn't leave the page inert behind a closed dialog
    return () => element.open && element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.listingDialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape: go back instead of only hiding the dialog, the route closes it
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
