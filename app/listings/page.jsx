
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import CompactView from "@/app/components/CompactView";
import SearchBar from "@/app/components/SearchBar";
import { getListings } from "../util/functions";
import { gallery } from "../util/styles";

// /listings?search=... => the marketplace, filtered by the search keyword when there is one
export default function ListingsPage({ searchParams }) {
  return (
    <div>
      <h1 className="listings-header">Listings</h1>
      <br />
      {/* reading cookies and searchParams must happen inside Suspense (cacheComponents is on) */}
      <Suspense fallback={<p>Loading listings…</p>}>
        <Listings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

// async server component: the marketplace, every listing (or the ones matching the search)
async function Listings({ searchParams }) {
    // the listing pages are for signed in users, even though GET /api/v1/listing itself is public
    const token = (await cookies()).get("authToken")?.value;
    if (!token) redirect("/login");

    // searchParams is a promise. no ?search= means show everything
    const search = ((await searchParams).search ?? "").toString().trim();

    // getListings returns null if the listing service is down or errors
    const listings = await getListings(search);
    if (!listings) return <p>Couldn&apos;t load listings.</p>;

    return (
        <>
            <SearchBar search={search} />

            {/* empty states: nothing matched the search, or nothing is listed at all */}
            {listings.length === 0 ? (
                <p className="p-4 text-zinc-500">
                    {search ? `No listings match "${search}".` : "Nothing is listed yet."}
                </p>
            ) : (
                <>
                    {search && <p className="px-4 pt-4 text-sm text-zinc-500">{listings.length} {listings.length === 1 ? "result" : "results"} for &quot;{search}&quot;</p>}
                    <ul className={gallery}>
                        {listings.map((listing) => (
                            <li key={listing._id}>
                              <Link href={`/listings/${listing._id}`}>
                                <CompactView listing={listing} />
                              </Link>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </>
    );
}
