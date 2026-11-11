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
        // aspect-square keeps every card a square, the image takes whatever height the text leaves
        <div  className="bg-[#0B0909]  rounded-[0.25em] border border-[#8C8C8C] aspect-square flex flex-col overflow-hidden rounded-md border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">

            {listing.imageUrl
                ? <img className="flex-1 min-h-0 w-full object-cover" src={listing.imageUrl} alt={listing.title} />
                : <div className="flex-1 min-h-0 flex items-center justify-center bg-zinc-100 text-sm text-zinc-500 dark:bg-zinc-800">No image</div>}

            <div className="p-3 flex flex-col gap-1">
                <div className="flex justify-between gap-2">
                    <p className="truncate font-medium">{listing.title}</p>
                    <p className="shrink-0">{price}</p>
                </div>

                <p className="truncate text-sm text-zinc-500">{listing.descriptionText}</p>

                <div className="flex justify-between gap-2 text-sm text-zinc-500">
                    {owner && (
                        <p className="truncate">
                            {owner.firstName} {owner.lastName}
                            {/* rating is { average, count }, React can't render the object itself */}
                            {owner.rating?.count > 0 && <span> ★ {owner.rating.average.toFixed(1)} ({owner.rating.count})</span>}
                        </p>
                    )}
                    {listing.quantity > 1 && <p className="shrink-0">{listing.quantity} available</p>}
                </div>
            </div>
        </div>
    )
}
