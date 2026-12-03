import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import ModerationQueue from "@/app/components/ModerationQueue";
import { getReports, isModerator } from "../util/functions";

// /admin: the moderation queue. the page is static, the async child reads the cookie (cacheComponents needs Suspense for that)
export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-4 text-muted">Loading reports…</p>}>
      <Moderation />
    </Suspense>
  );
}

async function Moderation() {
  const token = (await cookies()).get("authToken")?.value;
  if (!token) redirect("/login");

  // students get a message and no data is fetched
  if (!isModerator(token)) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-start gap-3 p-4">
        <h1 className="text-xl font-bold">You don&apos;t have access to moderation</h1>
        <p className="text-muted">Only moderators and admins can review reports.</p>
        <Link href="/listings" className="text-primary underline">Back to listings</Link>
      </div>
    );
  }

  // null means the service is down or the endpoint isn't deployed, the queue shows a message instead
  const [open, resolved] = await Promise.all([getReports(token, "open"), getReports(token, "resolved")]);

  // the queue shows "2h ago" from this time, so the server render and the browser agree.
  // a server component renders once per request, so reading the clock here is safe
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return <ModerationQueue open={open} resolved={resolved} now={now} />;
}
