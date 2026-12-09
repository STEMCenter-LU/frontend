import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { button } from "@/app/util/styles";
import SignOutButton from "@/app/components/SignOutButton";
import ChatsLink from "@/app/components/ChatsLink";
import { isAdmin, isModerator } from "@/app/util/functions";

// reads the cookie, so it sits in its own Suspense (cacheComponents). only moderators and admins see the link
async function ModerationLink() {
    const token = (await cookies()).get("authToken")?.value;
    if (!isModerator(token)) return null;
    return <Link href="/admin" className={button.Light}>Moderation</Link>;
}

// same idea for admins: the role management page
async function UsersLink() {
    const token = (await cookies()).get("authToken")?.value;
    if (!isAdmin(token)) return null;
    return <Link href="/admin/users" className={button.Light}>Users</Link>;
}

export function NavBar () {
    return (
        <header className="sticky top-0 z-50 w-full border-b border-border bg-surface/80 backdrop-blur">
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
                <Link href="/" className="text-xl font-bold tracking-tight text-foreground">
                    STEM Center
                </Link>

                <div className="flex items-center gap-2">
                    <Suspense fallback={null}>
                        <ModerationLink />
                    </Suspense>
                    <Suspense fallback={null}>
                        <UsersLink />
                    </Suspense>
                    <Link href="/listings" className={button.Light}>Listings</Link>
                    <Link href="/my-listings" className={button.Light}>My Listings</Link>
                    <ChatsLink />
                    <Link href="/profile" className={button.Light}>Profile</Link>
                    <span className="mx-2 h-6 w-px bg-border" aria-hidden="true" />

                    <SignOutButton />
                </div>
            </nav>
        </header>
    )
}