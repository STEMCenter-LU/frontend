import { Suspense } from "react";
import Link from "next/link";
import { createListing, editListing, getMyListings, listingFormOptions, removeListing, setListingStatus } from "@/controller/listing";
import CreateListing from "@/app/_components/CreateListing";
import ListingGrid from "@/app/_components/ListingGrid";
import ListingManager from "@/app/_components/ListingManager";
import styles from "../member.module.css";

export const metadata = { title: "My Listings" };

export default function MyListingsPage({ searchParams }) {
  return (
    <>
      <h1 className={styles.title}>My Listings</h1>
      <p className={styles.description}>Everything you&rsquo;ve published, most recently changed first.</p>
      {/* reads the session cookie => streams in */}
      <Suspense fallback={<div className={styles.placeholder} />}>
        <MyListings searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function MyListings({ searchParams }) {
  const { page } = await searchParams;
  const mine = await getMyListings(page);
  const create = <CreateListing action={createListing} options={listingFormOptions()} />;
  if (!mine) return <ListingGrid listings={null} first={create} />;

  return (
    // one manage modal for both sections, so a listing marked sold can move down without closing it
    <ListingManager
      listings={[...mine.current, ...mine.sold]}
      options={listingFormOptions()}
      actions={{ edit: editListing, setStatus: setListingStatus, remove: removeListing }}
    >
      <section aria-labelledby="current-title">
        <h2 id="current-title" className={styles.sectionTitle}>
          Current
        </h2>
        <ListingGrid listings={mine.current} first={create} showStatus manageable />
        <Pages page={mine.page} pageCount={mine.pageCount} />
      </section>

      <section className={styles.soldSection} aria-labelledby="sold-title">
        <h2 id="sold-title" className={styles.sectionTitle}>
          Sold
          {mine.sold.length > 0 && <span className={styles.sectionCount}>{mine.sold.length}</span>}
        </h2>
        <ListingGrid listings={mine.sold} empty="Listings you mark as sold move here." showStatus manageable />
      </section>
    </ListingManager>
  );
}

function Pages({ page, pageCount }) {
  if (pageCount < 2) return null;
  const href = (n) => (n === 1 ? "/my-listings" : `/my-listings?page=${n}`);
  return (
    <nav className={styles.pages} aria-label="Current listings pages">
      {page > 1 ? (
        <Link href={href(page - 1)} className={styles.pageLink}>
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <span className={styles.pageCount}>
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={href(page + 1)} className={styles.pageLink}>
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
