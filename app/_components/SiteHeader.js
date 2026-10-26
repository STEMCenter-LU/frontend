import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/controller/session";
import { signOut } from "@/controller/auth";
import NavLink from "./NavLink";
import styles from "./site.module.css";

export default function SiteHeader() {
  return (
    <header className={styles.topbar}>
      <Link href="/" className={styles.brand}>
        STEM Center
      </Link>
      {/* reads the session cookie => streams in, the rest of the page stays static */}
      <Suspense fallback={null}>
        <AccountNav />
      </Suspense>
    </header>
  );
}

async function AccountNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <nav className={styles.nav}>
        <Link href="/sign-in" className={styles.navLink}>
          Sign in
        </Link>
      </nav>
    );
  }
  return (
    <nav className={styles.nav}>
      <NavLink href="/listings">Listings</NavLink>
      <NavLink href="/my-listings">My Listings</NavLink>
      <NavLink href="/account">Account</NavLink>
      <form action={signOut} className={styles.signOut}>
        <button type="submit" className={styles.navLink}>
          Sign out
        </button>
      </form>
    </nav>
  );
}
