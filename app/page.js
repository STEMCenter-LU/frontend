import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/controller/session";
import { signOut } from "@/controller/auth";
import Mark from "./_components/Mark";
import styles from "./home.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}>
          <Mark className={styles.mark} />
          STEM Center
        </Link>
        {/* reads the session cookie => streams in, the rest of the page stays static */}
        <Suspense fallback={<span className={styles.meta}>…</span>}>
          <AccountNav />
        </Suspense>
      </header>

      <main className={styles.main}>
        <p className={styles.eyebrow}>Marketplace · coming soon</p>
        <h1 className={styles.title}>Books, equipment and tutoring, passed down through your program.</h1>
        <Suspense fallback={<div className={styles.ctaSpace} />}>
          <Greeting />
        </Suspense>
      </main>
    </div>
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
    <form action={signOut} className={styles.nav}>
      <span className={styles.meta}>{user.email}</span>
      <button type="submit" className={styles.navLink}>
        Sign out
      </button>
    </form>
  );
}

async function Greeting() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className={styles.cta}>
        <Link href="/sign-up" className={styles.button}>
          <span>Create an account</span>
          <span aria-hidden="true">→</span>
        </Link>
        <Link href="/sign-in" className={styles.secondary}>
          I already have one
        </Link>
      </div>
    );
  }
  return (
    <dl className={styles.readout}>
      <div>
        <dt>Signed in</dt>
        <dd>
          {user.firstName} {user.lastName}
        </dd>
      </div>
      <div>
        <dt>Program</dt>
        <dd>{user.program}</dd>
      </div>
      <div>
        <dt>Year</dt>
        <dd>{user.year}</dd>
      </div>
      <div>
        <dt>Role</dt>
        <dd>{user.role}</dd>
      </div>
    </dl>
  );
}
