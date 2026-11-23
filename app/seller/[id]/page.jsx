import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getUserById, getListings } from "@/app/util/functions";
import { gallery } from "@/app/util/styles";
import CompactView from "@/app/components/CompactView";
import RatingForm from "@/app/components/RatingForm";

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
  
  // Prevent double-slash 404s from Apache
  const baseUrl = (process.env.ACCOUNT_SERVICE_URL || 'https://lamp.vops.cc').replace(/\/+$/, '');

  // Fetch the ratings for THIS specific user (reviewee)
  const ratingsRes = await fetch(
    `${baseUrl}/api/v1/rating/user/${id}`,
    { 
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {} 
    }
  );
  
  const ratings = ratingsRes.ok ? await ratingsRes.json() : [];

  // Calculate the average and count RIGHT HERE in the Server Component
  const count = ratings.length;
  const average = count === 0 
    ? 0 
    : Number((ratings.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1));

  return (
    <>
      <header>
        <h1>Seller Info</h1>
        <p>{seller.firstName} {seller.lastName}</p>
        <p>Email: {seller.email}</p>
        
        {/* DISPLAY THE CALCULATED SCORE HERE, NOT seller.rating */}
        <p>
          {count === 0 
            ? "The Seller has no ratings yet" 
            : `Rating: ${average} ★ | Total ratings: ${count}`
          }
        </p>
      </header>

      {/* RatingForm ONLY submits and triggers router.refresh() */}
      <RatingForm sellerId={seller._id ?? seller.id ?? id} />
      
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
    const ownerId = typeof listing.Owner === "object" ? listing.Owner?._id : listing.Owner;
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