import { Suspense } from "react";
import Link from "next/link";
import { ConfirmEmailForm } from "@/app/_components/forms";
import styles from "@/app/_components/auth.module.css";

export const metadata = { title: "Confirm your email" };

export default function VerifyEmailPage({ searchParams }) {
  return (
    <>
      <h1 className={styles.title}>Confirm your email</h1>
      <p className={styles.description}>This is the last step in setting up your account.</p>
      <Suspense>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Confirm({ searchParams }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <p className={styles.description}>
        This link is missing its code. Open the link from your email again, or{" "}
        <Link href="/sign-in" className={styles.link}>
          sign in
        </Link>{" "}
        to get a new one.
      </p>
    );
  }
  return <ConfirmEmailForm token={String(token)} />;
}
