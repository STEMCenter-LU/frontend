// compact listing card for the marketplace grid (US-02). clicking it opens the listing's details
export function CompactView({
                                id, // listing _id, used to link to the details page
                                title,
                                priceCents, // stored in cents, same as the listing service returns
                                images = [], // image urls, first one is the thumbnail
                                status, // e.g. active / sold
                                program, // shown so users can tell what the item is for (US-07)
                                course,
                                seller, // { _id, firstName, lastName, rating } for the seller profile link (US-12)
                            }) {

    const price = priceCents > 0 ? `$${(priceCents / 100).toFixed(2)}` : "Free";

    return (
        <>
        </>
    )


}
