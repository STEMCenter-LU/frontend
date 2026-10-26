import { Suspense } from "react";
import ListingDetail from "@/app/_components/ListingDetail";
import ListingPopup from "@/app/_components/ListingPopup";
import styles from "../../../member.module.css";

export default function ListingPopupPage({ params }) {
  return (
    <ListingPopup titleId="listing-popup-title">
      <Suspense fallback={<div className={styles.listingLoading} aria-label="Loading listing" />}>
        <ListingDetail params={params} titleId="listing-popup-title" />
      </Suspense>
    </ListingPopup>
  );
}
