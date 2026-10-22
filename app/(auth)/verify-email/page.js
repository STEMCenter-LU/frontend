import { Suspense } from "react";
import Link from "next/link";
import { ConfirmEmailForm } from "../../_components/forms";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Confirm your email" };

export default function VerifyEmailPage({ searchParams }) {
  return (
    <>
      <p className={styles.eyebrow}>03 / Confirm email</p>
      <h1 className={styles.title}>One last step.</h1>
      <p className={styles.lede}>Confirm this is your school email to finish setting up your account.</p>
      <div className={styles.ruler} aria-hidden="true" />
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
      <p className={styles.lede}>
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
