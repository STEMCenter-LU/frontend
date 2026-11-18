// / => home page
import { Suspense } from "react";
import { cookies } from "next/headers";

import { getUser } from "./util/functions";
import Link from "next/link";

export default function Home() {

  return (
    <>
      {/* user part: reading cookies must happen inside Suspense (cacheComponents is on) */}
      <Suspense fallback={<p>Loading…</p>}>
        <User />
      </Suspense>
    </>
  );
}

// async server component: runs on the server, so the token never reaches the browser
// name must start with a capital letter, or React treats <user /> as an html tag
async function User() {
  // read the JWT saved by /api/auth/login
  const token = (await cookies()).get("authToken")?.value;

  const user = await getUser(token);
  if (!user) return <p>Couldn&apos;t load your account.</p>;

  return (
    <section>
      <h2>Welcome, {user.firstName} {user.lastName}</h2>
      {user.email && <p>{user.email}</p>}
      <div className="menu-options">
        <Link href={"/listings"}>Browse Listings</Link>
        <Link href="/createListing">Sell something</Link>
        <Link href={"/my-listings"}>View your listings</Link>
      </div>
    </section>
  );
}
