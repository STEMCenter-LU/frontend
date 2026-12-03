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
  const token = (await cookies()).get("authToken")?.value;

  // getUser sends you to /login if there's no token
  const user = await getUser(token);
  if (!user) return <p>Couldn&apos;t load your profile.</p>;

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
    // using divs since globals.css makes every section 80vh tall
    // plain divs on purpose: the global `section` rule in globals.css forces 80vh height
    <div className="mx-auto max-w-xl p-4 flex flex-col gap-4">
      <h1 className="text-2xl font-bold">My Profile</h1>

      <div className="flex items-center gap-4">
        {user.avatarUrl
          ? <img src={user.avatarUrl} alt="Avatar" width={80} height={80} className="rounded-full" />
          : <div className="w-20 h-20 rounded-full border flex items-center justify-center text-sm">No avatar</div>}
        <div>
          <p className="text-lg font-medium">{user.firstName} {user.lastName}</p>
          <p>{user.email}</p>
        </div>
      </div>

      <div className="border rounded p-4 flex flex-col gap-1">
        <p>School: {user.school?.name ?? "Not set"}</p>
        <p>Program: {user.program?.name ?? "Not set"}</p>
        <p>
          Years: {user.startStudyYear ?? "?"} - {user.endStudyYear ?? "?"}
          {user.isAlumni && " (Alumni)"}
        </p>
        <p>
          {count === 0
            ? "Rating: no ratings yet"
            : `Rating: ${average} ★ | Total ratings: ${count}`}
        </p>
      </div>

      <div className="flex gap-2">
        <Link href="/profile/edit" className={button.Dark}>Edit Profile</Link>
        <Link href="/my-listings" className={button.Light}>My Listings</Link>
      </div>
    </div>
  );
}
