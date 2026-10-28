// compact listing card for the marketplace grid (US-02). clicking it opens the listing's details

export default function CompactView({
                                listing,
                                seller, // { _id, firstName, lastName, rating } for the seller profile link (US-12)
                            }) {

    // price is in dollars
    const price = listing.price > 0 ? `$${Number(listing.price).toFixed(2)}` : "Free";

    // the listing service populates listing.Owner, use it when no seller is passed in
    const owner = seller ?? (typeof listing.Owner === "object" ? listing.Owner : null);

    return (
        <div className="p-4">

            {listing.imageUrl && <img src={listing.imageUrl} alt={listing.title} width="100%" height="80%" />}

            <div className="flex">
                <div className="">
                    <p>{listing.title}</p>
                    <p>{price}</p>
                </div>
                {/*    - - - - -         */}
                <div className="flex-1">
                    <p>{listing.descriptionText}</p>
                    {listing.quantity > 1 && <p>{listing.quantity} available</p>}
                </div>
                {/*    - - - - -         */}
                {owner && (
                    <div className="flex-1">
                        {owner.firstName} {owner.lastName}
                        {/* rating is { average, count }, React can't render the object itself */}
                        {owner.rating?.count > 0 && <span> ★ {owner.rating.average.toFixed(1)} ({owner.rating.count})</span>}
                    </div>
                )}
            </div>
        </div>
    )
}
