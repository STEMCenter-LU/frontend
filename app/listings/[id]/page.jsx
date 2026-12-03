import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import jwt from "jsonwebtoken";

import ListingView from "@/app/components/Listing";
import DeleteListingButton from "@/app/components/DeleteListingButton";
import MessageSellerButton from "@/app/components/MessageSellerButton";
import ReportButton from "@/app/components/ReportButton";
import { getListing } from "../../util/functions";
import { button } from "../../util/styles";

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

  // the owner gets the edit and delete buttons. decode only, the service checks the token itself
  const isOwner = jwt.decode(token)?.id === listing.Owner?._id;

  return (
  <>
    <ListingView listing={listing} />

    {isOwner && (
      <div className="flex gap-2 p-4">
        <Link href={`/listings/edit/${listing._id}`} className={button.Light}>Edit</Link>
        <DeleteListingButton id={listing._id} />
      </div>
    )}

    {!isOwner && (
      <div className="flex gap-2 p-4">
        <MessageSellerButton listingId={listing._id} isOwner={isOwner} />
        <ReportButton type="listing" targetId={listing._id} label="Report listing" />
      </div>
    )}
  </>
);
}
