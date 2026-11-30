import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import jwt from "jsonwebtoken";
import { getUserById, getListings } from "@/app/util/functions";
import { gallery } from "@/app/util/styles";
import CompactView from "@/app/components/CompactView";
import RatingForm from "@/app/components/RatingForm";
import ReportButton from "@/app/components/ReportButton";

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

  // who is looking. decode only, the services check the token themselves
  const viewerId = jwt.decode(token)?.id;
  const isOwnProfile = viewerId === id;

  // Prevent double-slash 404s from Apache
  const baseUrl = (process.env.ACCOUNT_SERVICE_URL || 'https://lamp.vops.cc').replace(/\/+$/, '');

  // Fetch the ratings for THIS specific user (reviewee), newest first
  const ratingsRes = await fetch(
    `${baseUrl}/api/v1/rating/user/${id}`,
    {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    }
  );
  const ratings = ratingsRes.ok ? await ratingsRes.json() : [];
  ratings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const count = ratings.length;
  const average = count === 0
    ? 0
    : Number((ratings.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1));

  // every listing they've had, sold ones included (the sold ones are how we know who traded with who)
  const listings = (await getListings("", { all: true })) ?? [];
  const ownerOf = (listing) => typeof listing.Owner === "object" ? listing.Owner?._id : listing.Owner;

  // you can rate someone once a sale between you is marked sold, either way round, and only once
  const tradedWith = listings.some((l) => l.status === "sold" && (
    (ownerOf(l) === viewerId && l.buyer === id) || (ownerOf(l) === id && l.buyer === viewerId)
  ));
  const alreadyRated = ratings.some((r) => r.Reviewer?._id === viewerId);

  return (
    <>
      <header>
        <h1>Seller Info</h1>
        <p>{seller.firstName} {seller.lastName}</p>
        <p>Email: {seller.email}</p>
        <p>
          {count === 0
            ? `${seller.firstName} has no ratings yet`
            : `Rating: ${average} ★ | Total ratings: ${count}`
          }
        </p>
      </header>

      {!isOwnProfile && (
        tradedWith && !alreadyRated
          ? <RatingForm sellerId={seller._id ?? seller.id ?? id} name={seller.firstName} />
          : <p className="text-sm text-muted">
              {alreadyRated
                ? `You've rated ${seller.firstName}.`
                : `You can rate ${seller.firstName} once a sale between you is marked as sold.`}
            </p>
      )}

      <Reviews ratings={ratings} canReport={isOwnProfile} />

      <SellerListings listings={listings.filter((l) => ownerOf(l) === id)} />
    </>
  );
}

// each review with who wrote it. the person they're about can report one that looks fake or abusive
function Reviews({ ratings, canReport }) {
  if (ratings.length === 0) return null;

  return (
    <section className="flex flex-col gap-3 p-4">
      <h2 className="text-lg font-bold">Reviews</h2>
      <ul className="flex flex-col gap-3">
        {ratings.map((r) => (
          <li key={r._id} className="rounded-md border border-border bg-surface p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <span className="text-accent">{"★".repeat(r.rating)}</span>
                <span className="text-muted">{"★".repeat(5 - r.rating)}</span>
                {" "}
                <Link href={`/seller/${r.Reviewer?._id}`} className="font-medium hover:underline">
                  {r.Reviewer?.firstName} {r.Reviewer?.lastName}
                </Link>
              </p>
              <p className="text-sm text-muted">{new Date(r.createdAt).toLocaleDateString()}</p>
            </div>
            {r.comment && <p className="mt-2">{r.comment}</p>}
            {canReport && (
              <div className="mt-2 flex justify-end">
                <ReportButton type="review" targetId={r._id} label="Report review" />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SellerListings({ listings }) {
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
