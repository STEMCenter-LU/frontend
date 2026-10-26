"use client";

import { useRef, useState } from "react";
import ListingForm from "./ListingForm";
import styles from "@/app/(member)/member.module.css";

// first box of the My Listings grid: opens a modal with the create-listing form
// action => the listing controller's createListing, passed down from the page (see forms.js for why it's wrapped)
export default function CreateListing({ action, options }) {
  const dialog = useRef(null);
  // a fresh form (empty fields, no old errors) every time the modal opens
  const [opened, setOpened] = useState(0);
  const [created, setCreated] = useState(null);

  function open() {
    setOpened((n) => n + 1);
    setCreated(null);
    dialog.current.showModal();
  }

  function onCreated(message) {
    dialog.current.close();
    setCreated(message);
  }

  return (
    <li className={styles.createItem}>
      <button type="button" className={styles.createCard} onClick={open} aria-haspopup="dialog">
        <span className={styles.createPlus} aria-hidden="true">
          +
        </span>
        <span className={styles.cardTitle}>Create listing</span>
        <span className={styles.meta}>Sell or give away a textbook, notes or equipment.</span>
      </button>
      {created && (
        <p className={styles.createdNote} role="status">
          {created}
        </p>
      )}

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="create-listing-title"
        // click on the backdrop (the dialog element itself, outside its content) closes it
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className={styles.dialogBody}>
          <div className={styles.dialogHeader}>
            <h2 id="create-listing-title" className={styles.dialogTitle}>
              Create listing
            </h2>
            <button type="button" className={styles.dialogClose} onClick={() => dialog.current.close()} aria-label="Close">
              ×
            </button>
          </div>
          {opened > 0 && (
            <ListingForm
              key={opened}
              action={action}
              options={options}
              doneStatus="created"
              onDone={onCreated}
              submitLabel="Publish listing"
              pendingLabel="Publishing"
            />
          )}
        </div>
      </dialog>
    </li>
  );
}
