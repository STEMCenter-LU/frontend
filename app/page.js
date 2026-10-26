import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/controller/session";
import SiteHeader from "@/app/_components/SiteHeader";
import site from "@/app/_components/site.module.css";
import styles from "./home.module.css";

export default function Home() {
  return (
    <div className={site.page}>
      <SiteHeader />

      <main className={styles.main}>
        <h1 className={styles.title}>Books, equipment and tutoring, passed down through your program.</h1>
        <p className={styles.description}>The marketplace isn&rsquo;t open yet.</p>
        <Suspense fallback={<div className={styles.ctaSpace} />}>
          <Greeting />
        </Suspense>
      </main>
    </div>
  );
}

async function Greeting() {
  const user = await getCurrentUser();
  return (
    <div className={styles.cta}>
      {user ? (
        <Link href="/listings" className={styles.button}>
          Browse listings
        </Link>
      ) : (
        <Link href="/sign-up" className={styles.button}>
          Create an account
        </Link>
      )}
    </div>
  );
}
