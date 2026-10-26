import { Suspense } from "react";
import Link from "next/link";
import ListingDetail from "@/app/_components/ListingDetail";
import styles from "../../member.module.css";

export const metadata = { title: "Listing" };

export default function ListingPage({ params }) {
  return (
    <div className={styles.listingPage}>
      <Link href="/listings" className={styles.back}>
        ← Listings
      </Link>
      <Suspense fallback={<div className={styles.listingLoading} aria-label="Loading listing" />}>
        <ListingDetail params={params} titleId="listing-title" />
      </Suspense>
    </div>
  );
}
