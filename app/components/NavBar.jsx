import Link from "next/link";
import { button } from "@/app/util/styles";
import SignOutButton from "@/app/components/SignOutButton";
import ChatsLink from "@/app/components/ChatsLink";

export function NavBar () {
    return (
        <header className="sticky top-0 z-50 w-full border-b border-border bg-surface/80 backdrop-blur">
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
                <Link href="/" className="text-xl font-bold tracking-tight text-foreground">
                    STEM Center
                </Link>

                <div className="flex items-center gap-2">
                    {/*{ //Dynamic based on perm level*/}
                    {/*    user.type === "" && <Link href="/admin" className={button.Light}>Admin</Link>*/}
                    {/*}*/}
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