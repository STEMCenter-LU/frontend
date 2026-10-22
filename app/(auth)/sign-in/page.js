import { Suspense } from "react";
import { SignInForm } from "../../_components/forms";
import { Notice } from "../../_components/fields";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }) {
  return (
    <>
      <p className={styles.eyebrow}>01 / Sign in</p>
      <h1 className={styles.title}>Welcome back.</h1>
      <p className={styles.lede}>Sign in with your school email.</p>
      <div className={styles.ruler} aria-hidden="true" />
      {/* the form stays in the static shell so nothing typed into it gets swapped out,
          only the notice reads searchParams (request data) and streams in behind the boundary */}
      <SignInForm
        notice={
          <Suspense>
            <ResetNotice searchParams={searchParams} />
          </Suspense>
        }
      />
    </>
  );
}

async function ResetNotice({ searchParams }) {
  const { reset } = await searchParams;
  return reset ? <Notice tone="success">Password updated. Sign in with your new password.</Notice> : null;
}
