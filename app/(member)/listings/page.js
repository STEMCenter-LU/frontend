import { Suspense } from "react";
import { getListings } from "@/controller/listing";
import ListingGrid from "@/app/_components/ListingGrid";
import styles from "../member.module.css";

export const metadata = { title: "Listings" };

export default function ListingsPage() {
  return (
    <>
      <h1 className={styles.title}>Listings</h1>
      <p className={styles.description}>Books, equipment and tutoring from students at your school.</p>
      {/* reads the session cookie => streams in */}
      <Suspense fallback={<div className={styles.placeholder} />}>
        <Listings />
      </Suspense>
    </>
  );
}

async function Listings() {
  return <ListingGrid listings={await getListings()} empty="No one at your school has listed anything yet." />;
}
