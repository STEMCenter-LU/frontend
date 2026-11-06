// /listings/edit/:id => edit form for one of the signed in user's listings
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";

import EditListingForm from "@/app/components/EditListingForm";
import { getListing } from "../../../util/functions";

export default function EditListingPage({ params }) {
  return (
    <div>
      <h1>Edit Listing</h1>
      {/* reading cookies must happen inside Suspense (cacheComponents is on) */}
      <Suspense fallback={<p>Loading listing…</p>}>
        <EditListing params={params} />
      </Suspense>
    </div>
  );
}

async function EditListing({ params }) {
  const token = (await cookies()).get("authToken")?.value;
  if (!token) redirect("/login");

  // read id from url params
  const { id } = await params;

  const listing = await getListing(id);
  if (!listing) return <p>Couldn&apos;t load this listing.</p>;

  // only the owner gets the form. the service checks this too
  if (jwt.decode(token)?.id !== listing.Owner?._id) return <p>You can only edit your own listings.</p>;

  return <EditListingForm listing={listing} />;
}
