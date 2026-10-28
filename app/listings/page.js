// /listings => all listings
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import ListingForm from "../components/ListingForm";
import CompactView from "@/app/components/CompactView";
import { getListings } from "../util/functions";
import { gallery } from "../util/styles";

export default function ListingsPage() {
  return (
    <div>
      <h1>Listings</h1>
      <br />
      {/* reading cookies must happen inside Suspense (cacheComponents is on) */}
      <Suspense fallback={<p>Loading listings…</p>}>
        <Listings />
      </Suspense>
      {/* <ListingForm/> */}
    </div>
  );
}

// async server component: the marketplace, every listing
async function Listings() {
    // the listing pages are for signed in users, even though GET /api/v1/listing itself is public
    const token = (await cookies()).get("authToken")?.value;
    if (!token) redirect("/login");

    // getListings returns null if the listing service is down or errors
    const listings = await getListings();
    if (!listings) return <p>Couldn&apos;t load listings.</p>;

    if (listings.length === 0) return <p>Nothing is listed yet.</p>;

    return (
        <ul className={gallery}>
            {listings.map((listing) => (
                <li key={listing._id}>
                  <Link href={`/listings/${listing._id}`}>
                    <CompactView listing={listing} />
                  </Link>
                </li>
            ))}
        </ul>
    );
}
