import Link from "next/link";
import { ManageButton } from "./ListingManager";
import ListingPhoto from "./ListingPhoto";
import styles from "@/app/(member)/member.module.css";

// listings from the listing controller; null => the backend has no listing service yet
// first => a box shown ahead of the listings (My Listings puts its Create listing card there)
// manageable => the member's own listings, a card opens the manage modal (a ListingManager around the grid)
// instead of the listing page
export default function ListingGrid({ listings, empty, showStatus = false, first = null, manageable = false }) {
  const unavailable = <p className={styles.empty}>Listings aren&rsquo;t available yet. Check back soon.</p>;
  if (!first) {
    if (listings === null) return unavailable;
    if (listings.length === 0) return <p className={styles.empty}>{empty}</p>;
  }
  return (
    <>
      <ul className={styles.grid}>
        {first}
        {listings?.map((listing) => (
          <li key={listing.id} className={styles.card}>
            {/* first photo on top, like a marketplace card */}
            <div className={styles.cardImage}>
              {listing.image ? (
                <ListingPhoto src={listing.image.src} alt="" />
              ) : (
                <span className={styles.cardNoImage}>{listing.category ?? "No photo"}</span>
              )}
              {showStatus && listing.status !== "active" && <span className={styles.cardBadge}>{listing.statusLabel}</span>}
            </div>
            <div className={styles.cardBody}>
              <p className={styles.price}>{listing.price}</p>
              <h2 className={styles.cardTitle}>
                {/* stretched over the whole card, so the card is the link */}
                {manageable ? (
                  <ManageButton id={listing.id} className={`${styles.cardLink} ${styles.cardButton}`}>
                    {listing.title}
                  </ManageButton>
                ) : (
                  // scroll={false}: the listing opens over the marketplace, which stays where it was
                  <Link href={`/listings/${listing.id}`} className={styles.cardLink} scroll={false}>
                    {listing.title}
                  </Link>
                )}
              </h2>
              <p className={styles.meta}>{[listing.category, listing.condition].filter(Boolean).join(" · ")}</p>
            </div>
          </li>
        ))}
      </ul>
      {first && listings === null && unavailable}
    </>
  );
}
