// /my-listings => listings created by the signed in user
// one url for everyone; who the user is comes from their authToken cookie, not the url
import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";

import { getUser, getListings } from  "../util/functions"
import CompactView from "@/app/components/CompactView";
import {redirect} from "next/navigation";

import CreateListing from "../components/CreateListing.jsx";
import { gallery } from "../util/styles";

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
export async function UserListings() {
  // read the jwt saved by /api/auth/login. no cookie = not signed in
  const token = (await cookies()).get("authToken")?.value;

  // getUser redirects to /login when signed out, returns null if the account service fails
  const user = await getUser(token);
  if (!user) return <p>Couldn&apos;t load your account.</p>;

  // getListings returns null if the listing service is down or errors
  // sold ones too, so the seller can still see what they've sold
  const allListings = await getListings("", { all: true });
  if (!allListings) return <p>Couldn&apos;t load your listings.</p>;

  // the service has no owner filter yet, so this user's are picked out here. Owner is populated with the full user
  const listings = allListings.filter((listing) => listing.Owner?._id === user._id);

  if (listings.length === 0) return <p>You haven&apos;t listed anything yet.</p>;

  // render one card per listing. these are all the user's own, so the seller is the user
  return (
    <ul className={gallery}>
      {listings.map((listing) => (
        <li key={listing._id}>
          <Link href={`/listings/${listing._id}`}>
          <CompactView
            listing={listing}
            seller={user}
            />
            </Link>
        </li>
      ))}
    </ul>
  );
}
