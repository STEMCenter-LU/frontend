import { Suspense } from "react";
import Link from "next/link";
import { ResetPasswordForm } from "../../_components/forms";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Choose a new password" };

export default function ResetPasswordPage({ searchParams }) {
  return (
    <>
      <h1 className={styles.title}>Choose a new password</h1>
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
      <p className={styles.description}>
        This link is missing its code.{" "}
        <Link href="/forgot-password" className={styles.link}>
          Request a new one
        </Link>
        .
      </p>
    );
  }
  return (
    <>
      <p className={styles.description}>This will sign you out on your other devices.</p>
      <ResetPasswordForm token={String(token)} />
    </>
  );
}
