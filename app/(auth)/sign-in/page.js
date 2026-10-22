import { Suspense } from "react";
import { SignInForm } from "../../_components/forms";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }) {
  return (
    <>
      <p className={styles.eyebrow}>01 / Sign in</p>
      <h1 className={styles.title}>Welcome back.</h1>
      <p className={styles.lede}>Sign in with your school email.</p>
      <div className={styles.ruler} aria-hidden="true" />
      {/* searchParams is request data => streams in behind the boundary */}
      <Suspense fallback={<SignInForm />}>
        <SignInWithNotice searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SignInWithNotice({ searchParams }) {
  const { reset } = await searchParams;
  return <SignInForm notice={reset ? "Password updated. Sign in with your new password." : null} />;
}
