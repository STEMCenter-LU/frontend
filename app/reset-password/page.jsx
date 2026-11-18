// /reset-password?token=... => set a new password with the token from the reset email
import { Suspense } from "react";
import ResetPasswordForm from "@/app/components/ResetPasswordForm";

export default function ResetPasswordPage({ searchParams }) {
  return (
    <>
      <h3 className="text-xl font-bold mb-4">Reset your password</h3>
      {/* reading searchParams must happen inside Suspense (cacheComponents is on) */}
      <Suspense fallback={<p>Loading…</p>}>
        <ResetPassword searchParams={searchParams} />
      </Suspense>
    </>
  );
}

// async server component: reads the token from the link so the form starts filled in
async function ResetPassword({ searchParams }) {
  const token = ((await searchParams).token ?? "").toString();
  return <ResetPasswordForm token={token} />;
}
