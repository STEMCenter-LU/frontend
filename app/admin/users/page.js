import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import jwt from "jsonwebtoken";

import UserRoles from "@/app/components/UserRoles";
import { getUsers, isAdmin } from "../../util/functions";

// /admin/users: change who is a moderator or admin. the page is static, the async child reads the cookie
export default function UsersPage() {
  return (
    <Suspense fallback={<p className="p-4 text-muted">Loading users…</p>}>
      <Users />
    </Suspense>
  );
}

async function Users() {
  const token = (await cookies()).get("authToken")?.value;
  if (!token) redirect("/login");

  // moderators and students get a message and no data is fetched
  if (!isAdmin(token)) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-start gap-3 p-4">
        <h1 className="text-xl font-bold">You don&apos;t have access to users</h1>
        <p className="text-muted">Only admins can change roles.</p>
        <Link href="/listings" className="text-primary underline">Back to listings</Link>
      </div>
    );
  }

  // null means the service is down or the call failed, the list shows a message instead
  const users = await getUsers(token);

  return <UserRoles users={users} currentUserId={jwt.decode(token).id} />;
}
