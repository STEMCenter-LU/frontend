import { Suspense } from "react";
import Link from "next/link";
import { ResetPasswordForm } from "../../_components/forms";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Choose a new password" };

export default function ResetPasswordPage({ searchParams }) {
  return (
    <>
      <p className={styles.eyebrow}>04 / Reset password</p>
      <h1 className={styles.title}>Choose a new password.</h1>
      <p className={styles.lede}>You&rsquo;ll be signed out on every other device.</p>
      <div className={styles.ruler} aria-hidden="true" />
      <Suspense>
        <Reset searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reset({ searchParams }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <p className={styles.lede}>
        This link is missing its code.{" "}
        <Link href="/forgot-password" className={styles.link}>
          Request a new one
        </Link>
        .
      </p>
    );
  }
  return <ResetPasswordForm token={String(token)} />;
}
