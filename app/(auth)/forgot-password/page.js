import { ForgotPasswordForm } from "../../_components/forms";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <p className={styles.eyebrow}>04 / Reset password</p>
      <h1 className={styles.title}>Forgot your password?</h1>
      <p className={styles.lede}>We&rsquo;ll email you a link to choose a new one. It works for an hour.</p>
      <div className={styles.ruler} aria-hidden="true" />
      <ForgotPasswordForm />
    </>
  );
}
