
import Link from "next/link";
import { button } from "../util/styles";

// Chat keeps this path through the Google sign-in redirect and opens that student's chat.
const GOOGLE_CHAT_DM_URL = "https://chat.google.com/u/0/dm/";

export default function Listing({
                                listing,
                                seller,
                                isOwner = false,
                            }) {

    // price is in dollars
    const price = listing.price > 0 ? `$${Number(listing.price).toFixed(2)}` : "Free";

    // the listing service populates listing.Owner, use it when no seller is passed in
    const owner = seller ?? (typeof listing.Owner === "object" ? listing.Owner : null);

    return (
        <div className="flex flex-col md:flex-row gap-6 p-4">

            {/* image on the left, the service stores one image url, so there's no carousel */}
            <div className="flex-1 bg-black flex justify-center">
                {listing.imageUrl && <img className="max-h-[80vh] object-contain" src={listing.imageUrl} alt={listing.title} />}
            </div>

            {/* details on the right */}
            <div className="md:w-96 flex flex-col gap-4">
                <div>
                    <h1 className="text-2xl font-bold">{listing.title}</h1>
                    <p className="text-xl">{price}</p>
                    <p className="text-sm text-gray-500">Listed {new Date(listing.createdAt).toLocaleDateString()}</p>
                </div>

                <hr />

                <div>
                    <h2 className="text-lg font-bold">Details</h2>
                    {listing.quantity != null && <p>Quantity: {listing.quantity}</p>}
                    <p>{listing.descriptionText}</p>
                </div>

                {owner && (
                    <>
                        <hr />
                        <div>
                            <h2 className="text-lg font-bold">Seller information</h2>
                            <Link href={`/seller/${owner._id}`} className="hover:underline text-blue-600">
                            <p>{owner.firstName} {owner.lastName}</p>
                            </Link>                
                            {/* rating is { average, count }, only shown once the seller has been rated */}
                            {owner.rating?.count > 0 && <p>★ {owner.rating.average.toFixed(1)} ({owner.rating.count})</p>}
                            {owner.email && !isOwner && (
                                <a
                                    className={`${button.Medium} mt-3 w-fit`}
                                    href={`${GOOGLE_CHAT_DM_URL}${encodeURIComponent(owner.email)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Message seller
                                </a>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
