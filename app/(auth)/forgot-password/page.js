import { ForgotPasswordForm } from "@/app/_components/forms";
import styles from "@/app/_components/auth.module.css";

export const metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className={styles.title}>Reset your password</h1>
      <p className={styles.description}>Enter your school email and we&rsquo;ll send you a link to reset it. The link expires after an hour.</p>
      <ForgotPasswordForm />
    </>
  );
}
