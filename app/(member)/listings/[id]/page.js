import { Suspense } from "react";
import Link from "next/link";
import ListingDetail from "@/app/_components/ListingDetail";
import styles from "../../member.module.css";

export const metadata = { title: "Listing" };

// a listing's own link opened directly (shared, or reloaded): the full page, same layout as the pop-up
export default function ListingPage({ params }) {
  return (
    <div className={styles.listingPage}>
      <Link href="/listings" className={styles.back}>
        ← Listings
      </Link>
      {/* reads the session cookie and the listing => streams in; signed out => sign in, then back here */}
      <Suspense fallback={<div className={styles.listingLoading} aria-label="Loading listing" />}>
        <ListingDetail params={params} titleId="listing-title" />
      </Suspense>
    </div>
  );
}
