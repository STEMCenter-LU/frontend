// /my-listings => listings created by the signed in user
// one url for everyone; who the user is comes from their authToken cookie, not the url
import { Suspense } from "react";
import { cookies } from "next/headers";

import { getUser } from  "../util/functions"
import CompactView from "@/app/components/CompactView";
import {redirect} from "next/navigation";

import CreateListing from "../components/CreateListing.jsx";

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
        <br />
      <div>
          <CreateListing />
      </div>
    </div>
  );
}


// async server component: runs on the server, so the token never reaches the browser
async function UserListings() {
  // read the jwt saved by /api/auth/login. no cookie = not signed in
  const token = (await cookies()).get("authToken")?.value;

  // getUser redirects to /login when signed out, returns null if the account service fails
  const user = await getUser(token);
  if (!user) return <p>Couldn&apos;t load your account.</p>;

  // ask the listing service for this user's listings.
  // seller=<id> filters to this user, the Bearer token proves who is asking
  // fetch throws if the service isn't running at all
  let res;
  try {
    res = await fetch(`${process.env.LISTING_SERVICE_URL}/api/v1/listings?seller=${user._id}`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
  } catch (err) {
    console.log(`My listings error: listing service unreachable at ${process.env.LISTING_SERVICE_URL} (${err.cause?.code ?? err.message})`);
    return <p>Listings are unavailable right now.</p>;
  }

  // error handle: expired token (401) or service down
  if (!res.ok) {
    console.log(`My listings error: ${await res.text()}`);
    return <p>Couldn&apos;t load your listings.</p>;
  }

  // response body: { success, listings, total, page, limit }
  const { listings } = await res.json();

  if (listings.length === 0) return <p>You haven&apos;t listed anything yet.</p>;

  // render one card per listing. these are all the user's own, so the seller is the user
  return (
    <ul>
      {listings.map((listing) => (
        <li key={listing._id} className="listing-item">
          <CompactView
            listing={listing}
            seller={user}
            />
        </li>
      ))}
    </ul>
  );
}
