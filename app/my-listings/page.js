// /my-listings => listings created by the signed in user
// one url for everyone; who the user is comes from their authToken cookie, not the url

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";

import { getUser } from  "../util/functions"

export default function MyListingsPage() {
  return (
    <div>
      {/* static part: no user data, so it shows instantly */}
      <h1>My Listings</h1>

      {/* user part: reading cookies must happen inside Suspense (cacheComponents is on).
          fallback shows until UserListings finishes loading */}
      <Suspense fallback={<p>Loading your listings…</p>}>
        <UserListings />
      </Suspense>
    </div>
  );
}

// async server component: runs on the server, so the token never reaches the browser
async function UserListings() {
  // read the jwt saved by /api/auth/login. no cookie = not signed in
  const token = (await cookies()).get("authToken")?.value;


  const payload = getUser(token);

  // ask the listing service for this user's listings.
  // seller=<id> filters to this user, the Bearer token proves who is asking
  const res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listings?seller=${payload.id}`, {
    headers: { "Authorization": `Bearer ${token}` }
  });

  // error handle: expired token (401) or service down
  if (!res.ok) {
    console.log(`My listings error: ${await res.text()}`);
    return <p>Couldn&apos;t load your listings.</p>;
  }

  // response body: { success, listings, total, page, limit }
  const { listings } = await res.json();

  if (listings.length === 0) return <p>You haven&apos;t listed anything yet.</p>;

  // render one row per listing. priceCents is stored in cents, so divide by 100 for dollars
  return (
    <ul>
      {listings.map((listing) => (
        <li key={listing._id}>
          {listing.title} - {listing.priceCents === 0 ? "Free" : `$${(listing.priceCents / 100).toFixed(2)}`} ({listing.status})
        </li>
      ))}
    </ul>
  );
}
