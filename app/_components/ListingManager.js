"use client";

import { createContext, use, useCallback, useEffect, useRef, useState } from "react";
import { ManageListing } from "./ListingOwnerPanel";
import Modal from "./Modal";

const OpenListing = createContext(null);

// My Listings: clicking a card opens one manage modal for the whole grid, kept outside the list so
// re-sorting after a change doesn't move the open dialog; listings arrive fresh after every change
export default function ListingManager({ listings, options, actions, children }) {
  const dialog = useRef(null);
  // opened => a fresh form (current values, no old errors) every time the modal opens
  const [selected, setSelected] = useState(null);
  const listing = selected && listings?.find((item) => item.id === selected.id);

  const open = useCallback((id) => {
    setSelected((prev) => ({ id, opened: (prev?.opened ?? 0) + 1 }));
    dialog.current.showModal();
  }, []);

  // deleted => it's gone from the list
  useEffect(() => {
    if (selected && !listing) dialog.current?.close();
  }, [selected, listing]);

  return (
    <OpenListing value={open}>
      {children}
      <Modal ref={dialog} title="Manage listing" titleId="manage-listing-title" onClose={() => setSelected(null)}>
        {listing && <ManageListing key={selected.opened} listing={listing} options={options} actions={actions} />}
      </Modal>
    </OpenListing>
  );
}

// a card's title: opens the manage modal for that listing
export function ManageButton({ id, className, children }) {
  const open = use(OpenListing);
  return (
    <button type="button" className={className} onClick={() => open(id)} aria-haspopup="dialog">
      {children}
    </button>
  );
}
