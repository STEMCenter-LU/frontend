import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { getUser } from "@/app/util/functions";
import { button } from "@/app/util/styles";

export default function ProfilePage() {
  return (
    <Suspense fallback={<p>Loading profile...</p>}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get("authToken")?.value;

  // getUser redirects to /login if not signed in
  const user = await getUser(token);
  if (!user) return <p>Couldn&apos;t load your profile.</p>;

  // same rating math as the seller page
  const baseUrl = (process.env.ACCOUNT_SERVICE_URL || "https://lamp.vops.cc").replace(/\/+$/, "");
  const ratingsRes = await fetch(`${baseUrl}/api/v1/rating/user/${user._id}`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}` },
  });
  const ratings = ratingsRes.ok ? await ratingsRes.json() : [];
  const count = ratings.length;
  const average = count === 0
    ? 0
    : Number((ratings.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1));

  return (
    <>
      <header>
        <h1>My Profile</h1>
        {user.avatarUrl
          ? <img src={user.avatarUrl} alt="Avatar" width={96} height={96} />
          : <p>(No avatar)</p>}
        <p>{user.firstName} {user.lastName}</p>
        <p>Email: {user.email}</p>
      </header>

      <section>
        <h2>School</h2>
        <p>School: {user.school?.name ?? "Not set"}</p>
        <p>Program: {user.program?.name ?? "Not set"}</p>
        <p>
          Years: {user.startStudyYear ?? "?"} - {user.endStudyYear ?? "?"}
          {user.isAlumni && " (Alumni)"}
        </p>
      </section>

      <section>
        <h2>Rating</h2>
        <p>
          {count === 0
            ? "You have no ratings yet"
            : `Rating: ${average} ★ | Total ratings: ${count}`}
        </p>
      </section>

      <div className="flex gap-2">
        <Link href="/profile/edit" className={button.Dark}>Edit Profile</Link>
        <Link href="/my-listings" className={button.Light}>My Listings</Link>
      </div>
    </>
  );
}
