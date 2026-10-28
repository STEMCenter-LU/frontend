

export default function Listing({
                                listing,
                                seller, 
                            }) {

    // price is in dollars
    const price = listing.price > 0 ? `$${Number(listing.price).toFixed(2)}` : "Free";

    // the listing service populates listing.Owner, use it when no seller is passed in
    const owner = seller ?? (typeof listing.Owner === "object" ? listing.Owner : null);

    return (
        <div className="w-9/10 mx-auto flex flex-col gap-4">
            <h2>{listing.title}</h2>

            {/* the service stores one image url, so there's no carousel */}
            {listing.imageUrl && <img className="w-full max-h-[60vh] object-cover" src={listing.imageUrl} alt={listing.title} />}

            {/* description on the left, quantity and price side by side on the right */}
            <div className="flex items-start justify-between gap-4">
                <p className="flex-1">{listing.descriptionText}</p>
                <div className="flex gap-4 shrink-0">
                    {listing.quantity != null && <p>Qty: {listing.quantity}</p>}
                    <p>{listing.price > 0 ? price : <strong>{price}</strong>}</p>
                </div>
            </div>

            {owner && (
                <div className="flex justify-between">
                    <p>{owner.firstName} {owner.lastName}</p>
                    {/* rating is { average, count }, only shown once the seller has been rated */}
                    {owner.rating?.count > 0 && <p>★ {owner.rating.average.toFixed(1)} ({owner.rating.count})</p>}
                </div>
            )}
        </div>
    )
}
