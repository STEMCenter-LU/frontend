import { Suspense } from "react";
import { DevSignIn, SignInForm } from "@/app/_components/forms";
import { Notice } from "@/app/_components/fields";
import styles from "@/app/_components/auth.module.css";

export const metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }) {
  return (
    <>
      <h1 className={styles.title}>Sign in</h1>
      {/* the form stays in the static shell so nothing typed into it gets swapped out,
          only the notice reads searchParams (request data) and streams in behind the boundary */}
      <SignInForm
        notice={
          <Suspense>
            <ResetNotice searchParams={searchParams} />
          </Suspense>
        }
      />
      {/* `next build` sets NODE_ENV=production, so production never renders it */}
      {process.env.NODE_ENV === "development" && <DevSignIn />}
    </>
  );
}

async function ResetNotice({ searchParams }) {
  const { reset } = await searchParams;
  return reset ? <Notice tone="success">Password updated. Sign in with your new password.</Notice> : null;
}
