// /forgot-password => request a password reset email
import ForgotPasswordForm from "@/app/components/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <>
      <h3 className="text-xl font-bold mb-4">Forgot your password?</h3>
      <ForgotPasswordForm />
    </>
  );
}
