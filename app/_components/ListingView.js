import ListingGallery from "./ListingGallery";
import CopyLink from "./CopyLink";
import styles from "@/app/(member)/member.module.css";

// one listing, marketplace style: photos on the left; title, price, when and who, details and description on the right
// listing => the listing controller's getListing; owner => the seller's tools, shown instead of "Message seller" on their own
// titleId => the heading's id, so a pop-up can be named by it
export default function ListingView({ listing, owner = null, titleId }) {
  const { seller } = listing;

  return (
    <article className={styles.listingView}>
      <div className={styles.listingMedia}>
        <ListingGallery images={listing.images} title={listing.title} fallback={listing.category} />
      </div>

      <div className={styles.listingInfo}>
        <h1 id={titleId} className={styles.listingTitle}>
          {listing.title}
        </h1>
        <p className={styles.listingPrice}>{listing.price}</p>
        <p className={styles.listingListed}>
          {listing.status !== "active" && <span className={styles.status}>{listing.statusLabel}</span>}
          {listing.listedAgo && (
            <span>
              Listed <time title={listing.listedAt ?? undefined}>{listing.listedAgo}</time>
            </span>
          )}
        </p>

        {!listing.isMine && (
          <div className={styles.listingActions}>
            {seller.message && (
              <a href={seller.message} className={`${styles.button} ${styles.primary} ${styles.messageButton}`}>
                Message seller
              </a>
            )}
            <CopyLink path={`/listings/${listing.id}`} />
          </div>
        )}

        <section className={styles.listingSection} aria-labelledby={`${listing.id}-details`}>
          <h2 id={`${listing.id}-details`} className={styles.listingHeading}>
            Details
          </h2>
          <dl className={styles.listingDetails}>
            <div>
              <dt>Condition</dt>
              <dd>{listing.condition}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{listing.category}</dd>
            </div>
            {listing.isbn && (
              <div>
                <dt>ISBN</dt>
                <dd>{listing.isbn}</dd>
              </div>
            )}
          </dl>
          <p className={listing.description ? styles.listingDescription : styles.valuePlaceholder}>
            {listing.description ?? "No description."}
          </p>
        </section>

        <section className={styles.listingSection} aria-labelledby={`${listing.id}-seller`}>
          <h2 id={`${listing.id}-seller`} className={styles.listingHeading}>
            Seller information
          </h2>
          <div className={styles.sellerCard}>
            <span className={styles.sellerAvatar} aria-hidden="true">
              {seller.initials}
            </span>
            <div className={styles.sellerText}>
              <p className={styles.sellerName}>{listing.isMine ? "You" : (seller.name ?? "A student at your school")}</p>
              <p className={styles.meta}>
                {[
                  seller.program,
                  seller.rating ? `★ ${seller.rating.average} (${seller.rating.count})` : "No ratings yet",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {seller.email && !listing.isMine && (
                <a href={seller.message} className={styles.sellerEmail}>
                  {seller.email}
                </a>
              )}
            </div>
          </div>
        </section>

        {owner}
      </div>
    </article>
  );
}
