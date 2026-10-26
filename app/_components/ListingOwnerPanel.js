"use client";

import { useActionState, useCallback, useRef, useState } from "react";
import ListingForm from "./ListingForm";
import Modal from "./Modal";
import { Notice } from "./fields";
import styles from "@/app/(member)/member.module.css";

const initial = { status: "idle" };

// the seller's tools on their own listing page; actions => the listing controller's server actions, passed down from the page
// editable => still active or pending, the backend refuses changes once sold or taken down (deleting stays open)
export default function ListingOwnerPanel({ listing, options, actions }) {
  return (
    <section className={styles.owner} aria-labelledby="owner-title">
      <h2 id="owner-title" className={styles.ownerTitle}>
        Manage your listing
      </h2>

      {listing.editable ? (
        <StatusPicker id={listing.id} status={listing.status} action={actions.setStatus} />
      ) : (
        <Locked listing={listing} />
      )}

      <div className={styles.ownerActions}>
        {listing.editable && <EditListing listing={listing} options={options} action={actions.edit} />}
        <DeleteListing id={listing.id} action={actions.remove} />
      </div>
    </section>
  );
}

// the My Listings modal's body: the edit form already open, then one quiet row with delete and the status
export function ManageListing({ listing, options, actions }) {
  const [saved, setSaved] = useState(null);

  return (
    <>
      {listing.editable ? (
        <>
          {saved && <Notice tone="success">{saved}</Notice>}
          <ListingForm
            action={actions.edit}
            options={options}
            id={listing.id}
            initialValues={listing.form}
            doneStatus="saved"
            onDone={setSaved}
            submitLabel="Save changes"
            pendingLabel="Saving"
          />
        </>
      ) : (
        <>
          <p className={styles.manageListingTitle}>{listing.title}</p>
          <Locked listing={listing} />
        </>
      )}

      <div className={styles.manageFooter}>
        <DeleteListing id={listing.id} action={actions.remove} quiet />
        {listing.editable && <StatusPicker id={listing.id} status={listing.status} action={actions.setStatus} compact />}
      </div>
    </>
  );
}

function Locked({ listing }) {
  return (
    <p className={styles.meta}>
      {listing.status === "sold"
        ? "This listing is sold, so it can't be changed any more."
        : `A moderator took this listing down${listing.removalReason ? `: ${listing.removalReason}` : "."}`}
    </p>
  );
}

// quiet => a plain red text button, for the modal's footer
function DeleteListing({ id, action, quiet = false }) {
  return (
    <ConfirmAction
      triggerClassName={quiet ? styles.quietDanger : undefined}
      label="Delete listing"
      title="Delete this listing?"
      body="It disappears from the marketplace and from My Listings. This can't be undone."
      confirmLabel="Delete listing"
      pendingLabel="Deleting"
      action={action}
      fields={{ id }}
      danger
    />
  );
}

// available | pending | sold in one segmented control; sold is final, so that segment asks first
// compact => just the control (the modal's footer), otherwise with a line on what pending means
function StatusPicker({ id, status, action, compact = false }) {
  const [state, submit, pending] = useActionState((prevState, formData) => action(prevState, formData), initial);

  return (
    <div className={compact ? styles.statusCompact : styles.statusPicker}>
      <div className={styles.segmented} role="group" aria-label="Listing status">
        {/* display: contents, so its buttons line up with the Sold segment */}
        <form action={submit} className={styles.statusForm}>
          <input type="hidden" name="id" value={id} />
          {[
            ["active", "Available"],
            ["reserved", "Pending"],
          ].map(([value, text]) => (
            <button
              key={value}
              type="submit"
              name="status"
              value={value}
              className={styles.statusOption}
              aria-pressed={status === value}
              disabled={pending || status === value}
            >
              {text}
            </button>
          ))}
        </form>
        <ConfirmAction
          label="Sold"
          triggerClassName={styles.statusOption}
          title="Mark this listing as sold?"
          body="It leaves the marketplace, and you won't be able to edit it or change its status again."
          confirmLabel="Mark as sold"
          pendingLabel="Saving"
          action={action}
          fields={{ id, status: "sold" }}
        />
      </div>
      {!compact && (
        <p className={styles.hint}>
          {status === "reserved"
            ? "Students see this listing as a pending transaction while you arrange the sale."
            : "Set it to pending once you've agreed on a sale, so others know it's spoken for."}
        </p>
      )}
      {state.status === "error" && (
        <p className={styles.statusError} role="alert">
          {state.message}
        </p>
      )}
    </div>
  );
}

function EditListing({ listing, options, action }) {
  const dialog = useRef(null);
  // a fresh form (current values, no old errors) every time the modal opens
  const [opened, setOpened] = useState(0);
  const [saved, setSaved] = useState(null);

  function open() {
    setOpened((n) => n + 1);
    setSaved(null);
    dialog.current.showModal();
  }

  const onSaved = useCallback((message) => {
    dialog.current.close();
    setSaved(message);
  }, []);

  return (
    <>
      <button type="button" className={styles.button} onClick={open} aria-haspopup="dialog">
        Edit listing
      </button>
      {saved && (
        <p className={styles.createdNote} role="status">
          {saved}
        </p>
      )}
      <Modal ref={dialog} title="Edit listing" titleId="edit-listing-title">
        {opened > 0 && (
          <ListingForm
            key={opened}
            action={action}
            options={options}
            id={listing.id}
            initialValues={listing.form}
            doneStatus="saved"
            onDone={onSaved}
            submitLabel="Save changes"
            pendingLabel="Saving"
          />
        )}
      </Modal>
    </>
  );
}

// a button that asks before running action with fields; the action redirects or refreshes the page when it's done
// triggerClassName => replaces the trigger's button look (a status segment, a quiet delete)
function ConfirmAction({ label, title, body, confirmLabel, pendingLabel, action, fields, danger = false, triggerClassName }) {
  const dialog = useRef(null);
  const [state, submit, pending] = useActionState(async (prevState, formData) => {
    const next = await action(prevState, formData);
    if (next?.status !== "error") dialog.current?.close();
    return next;
  }, initial);
  const titleId = `confirm-${label.toLowerCase().replaceAll(" ", "-")}`;

  return (
    <>
      <button
        type="button"
        className={triggerClassName ?? `${styles.button} ${danger ? styles.danger : ""}`}
        onClick={() => dialog.current.showModal()}
        aria-haspopup="dialog"
      >
        {label}
      </button>
      <Modal ref={dialog} title={title} titleId={titleId} small>
        <form action={submit}>
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <p className={styles.confirmBody}>{body}</p>
          {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
          <div className={styles.confirmActions}>
            <button type="button" className={styles.button} onClick={() => dialog.current.close()}>
              Cancel
            </button>
            <button
              type="submit"
              className={`${styles.button} ${danger ? styles.dangerSolid : styles.primary}`}
              disabled={pending}
            >
              {pending ? `${pendingLabel}…` : confirmLabel}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
