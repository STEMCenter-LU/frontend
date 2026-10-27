// compact listing card for the marketplace grid (US-02). clicking it opens the listing's details

export default function CompactView({
                                listing,
                                seller, // { _id, firstName, lastName, rating } for the seller profile link (US-12)
                            }) {

    // priceCents is stored in cents, so divide by 100 for dollars
    const price = listing.priceCents > 0 ? `$${(listing.priceCents / 100).toFixed(2)}` : "Free";


    return (
        <div className="p-4">

            <img src={listing.images?.[0]} alt={listing.title} width="100%" height="80%" />

            <div className="flex">
                <div>
                    <p>{listing.title}</p>
                    <p>{price}</p>
                </div>
                {/*    - - - - -         */}
                <div className="flex">
                    <p>{listing.status}</p>
                    <p>{listing.course}</p>
                    <p>{listing.program}</p>
                </div>
                {/*    - - - - -         */}
                <div className="flex">
                    {seller.firstName} {seller.lastName}
                    {seller.rating}
                </div>
            </div>
        </div>
    )
}
