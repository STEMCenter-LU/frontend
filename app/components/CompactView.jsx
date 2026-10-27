// compact listing card for the marketplace grid (US-02). clicking it opens the listing's details

export default function CompactView({
                                listing,
                                seller, // { _id, firstName, lastName, rating } for the seller profile link (US-12)
                            }) {

    // priceCents is stored in cents, so divide by 100 for dollars
    const price = listing.priceCents > 0 ? `$${(listing.priceCents / 100).toFixed(2)}` : "Free";

    // the listing service populates listing.seller, use it when no seller is passed in
    const owner = seller ?? (typeof listing.seller === "object" ? listing.seller : null);

    // images are { url, alt }
    const image = listing.images?.[0];

    return (
        <div className="p-4">

            {image && <img src={image.url} alt={image.alt || listing.title} width="100%" height="80%" />}

            <div className="flex">
                <div>
                    <p>{listing.title}</p>
                    <p>{listing.price}</p>
                </div>
                {/*    - - - - -         */}
                <div className="flex">
                    <p>{listing.status}</p>
                    <p>{listing.courses?.join(", ")}</p>
                    <p>{listing.programs?.join(", ")}</p>
                </div>
                {/*    - - - - -         */}
                {owner && (
                    <div className="flex">
                        {owner.firstName} {owner.lastName}
                        {/* rating is { average, count }, React can't render the object itself */}
                        {owner.rating?.count > 0 && <span> ★ {owner.rating.average.toFixed(1)} ({owner.rating.count})</span>}
                    </div>
                )}
            </div>
        </div>
    )
}
