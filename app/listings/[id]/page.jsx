import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import jwt from "jsonwebtoken";

import ListingView from "@/app/components/Listing";
import DeleteListingButton from "@/app/components/DeleteListingButton";
import MessageSellerButton from "@/app/components/MessageSellerButton";
import ReportButton from "@/app/components/ReportButton";
import MarkSoldButton from "@/app/components/MarkSoldButton";
import { getListing, getListingBuyers, getUserById } from "../../util/functions";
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
  const userId = jwt.decode(token)?.id;
  const isOwner = userId === listing.Owner?._id;

  if (listing.status === "sold") return <SoldListing listing={listing} userId={userId} isOwner={isOwner} token={token} />;

  // only the owner needs the people who messaged about it, to pick who bought it
  const buyers = isOwner ? await getListingBuyers(listing._id, token) : [];

  return (
  <>
    <ListingView listing={listing} />

    {isOwner && (
      <div className="flex gap-2 p-4">
        <MarkSoldButton listingId={listing._id} buyers={buyers} />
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

// a sold listing is off the market: no messaging or editing, and the two people in the sale get a nudge to rate each other
async function SoldListing({ listing, userId, isOwner, token }) {
  const isBuyer = userId === listing.buyer;
  const buyer = isOwner ? await getUserById(listing.buyer, token) : null;

  return (
    <>
      <ListingView listing={listing} />

      <div className="m-4 flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface p-4">
        <span className="rounded-full bg-accent px-3 py-1 text-sm font-medium">Sold</span>

        {isOwner && <p className="flex-1">You sold this{buyer && ` to ${buyer.firstName} ${buyer.lastName}`}.</p>}
        {isBuyer && <p className="flex-1">You bought this from {listing.Owner?.firstName}.</p>}
        {!isOwner && !isBuyer && <p className="flex-1">This item has been sold.</p>}

        {isOwner && buyer && <Link href={`/seller/${listing.buyer}`} className={button.Dark}>Rate {buyer.firstName}</Link>}
        {isBuyer && <Link href={`/seller/${listing.Owner?._id}`} className={button.Dark}>Rate {listing.Owner?.firstName}</Link>}
        {isOwner && <DeleteListingButton id={listing._id} />}
      </div>
    </>
  );
}
