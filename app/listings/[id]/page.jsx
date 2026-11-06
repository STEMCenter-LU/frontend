import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import ListingView from "@/app/components/Listing";
import { getListing } from "../../util/functions";

export default function ListingPage({ params }) {
  return (
    <div>
      <Suspense fallback={<p>Loading listing…</p>}>
        <ListingDetails params={params} />
      </Suspense>
    </div>
  );
}

async function ListingDetails({ params }) {
  const token = (await cookies()).get("authToken")?.value;
  if (!token) redirect("/login");

  const { id } = await params;

  const listing = await getListing(id);
  if (!listing) return <p>Couldn&apos;t load this listing.</p>;

  return <ListingView listing={listing} />;
}