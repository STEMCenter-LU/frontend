import { Suspense } from "react";
import { DevSignIn, SignInForm } from "@/app/_components/forms";
import { Notice } from "@/app/_components/fields";
import { safeReturnPath } from "@/controller/session";
import styles from "@/app/_components/auth.module.css";

export const metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }) {
  const returnTo = (
    <Suspense>
      <ReturnTo searchParams={searchParams} />
    </Suspense>
  );
  return (
    <>
      <h1 className={styles.title}>Sign in</h1>
      <SignInForm
        notice={
          <Suspense>
            <ResetNotice searchParams={searchParams} />
          </Suspense>
        }
        returnTo={returnTo}
      />
      {process.env.NODE_ENV === "development" && <DevSignIn returnTo={returnTo} />}
    </>
  );
}

async function ResetNotice({ searchParams }) {
  const { reset } = await searchParams;
  return reset ? <Notice tone="success">Password updated. Sign in with your new password.</Notice> : null;
}

async function ReturnTo({ searchParams }) {
  const next = safeReturnPath((await searchParams).next);
  return next ? <input type="hidden" name="next" value={next} /> : null;
}
