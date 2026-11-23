import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getUserById, getListings } from "@/app/util/functions";
import { gallery } from "@/app/util/styles";
import CompactView from "@/app/components/CompactView";
// import CompactView and your styles (gallery) from wherever they live

export default function SellersPage({ params }) {
  return (
    <Suspense fallback={<p>Loading seller...</p>}>
      <SellerContent params={params} />
    </Suspense>
  );
}

async function SellerContent({ params }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const token = cookieStore.get("authToken")?.value;

  const seller = await getUserById(id, token);
  if (!seller) notFound();

  return (
    <>
      <header>
        <h1>Seller Info</h1>
        <p>{seller.firstName} {seller.lastName}</p>
        <p>Email: {seller.email}</p>
        <p>{seller.rating.count === 0 ? "The Seller has no ratings yet" : `Rating:${seller.rating.average} | Total ratings: ${seller.rating.count}`}</p>

      </header>

      <Suspense fallback={<p>Loading seller listings...</p>}>
        <SellerListings sellerId={id} />
      </Suspense>
    </>
  );
}

async function SellerListings({ sellerId }) {
  const allListings = await getListings();
  if (!allListings) return <p>Couldn&apos;t load listings.</p>;

  const listings = allListings.filter((listing) => {
    const ownerId =
      typeof listing.Owner === "object" ? listing.Owner?._id : listing.Owner;
    return ownerId === sellerId;
  });

  if (listings.length === 0) {
    return <p>This seller hasn&apos;t listed anything yet.</p>;
  }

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