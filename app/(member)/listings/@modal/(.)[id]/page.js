import { Suspense } from "react";
import ListingDetail from "@/app/_components/ListingDetail";
import ListingPopup from "@/app/_components/ListingPopup";
import styles from "../../../member.module.css";

// a listing clicked in the marketplace: shown over it, the address bar has its own link (/listings/<id>)
export default function ListingPopupPage({ params }) {
  return (
    <ListingPopup titleId="listing-popup-title">
      {/* reads the session cookie and the listing => streams in */}
      <Suspense fallback={<div className={styles.listingLoading} aria-label="Loading listing" />}>
        <ListingDetail params={params} titleId="listing-popup-title" />
      </Suspense>
    </ListingPopup>
  );
}
