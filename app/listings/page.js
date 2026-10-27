// /listings => all listings
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import ListingForm from "../components/ListingForm";
import CompactView from "@/app/components/CompactView";

export default function ListingsPage() {
  return (
    <div>
      <h1>Listings</h1>
      <br />
      {/* reading cookies must happen inside Suspense (cacheComponents is on) */}
      <Suspense fallback={<p>Loading listings…</p>}>
        <Listings />
      </Suspense>
      <ListingForm/>
    </div>
  );
}

// async server component: the marketplace, active listings newest first
async function Listings() {
    // every listing route needs a signed in user
    const token = (await cookies()).get("authToken")?.value;
    if (!token) redirect("/login");

    // fetch throws if the service isn't running at all
    let res;
    try {
        res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listings`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
    } catch (err) {
        console.log(`Listings error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
        return <p>Listings are unavailable right now.</p>;
    }

    // error handle: expired token (401) or service error
    if (!res.ok) {
        console.log(`Listings error: ${await res.text()}`);
        return <p>Couldn&apos;t load listings.</p>;
    }

    // response body: { success, listings, total, page, limit }, each listing's seller populated
    const { listings } = await res.json();

    if (listings.length === 0) return <p>Nothing is listed yet.</p>;

    return (
        <ul>
            {listings.map((listing) => (
                <li key={listing._id}>
                    <CompactView listing={listing} />
                </li>
            ))}
        </ul>
    );
}
