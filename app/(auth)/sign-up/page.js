import { SignUpForm } from "../../_components/forms";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <p className={styles.eyebrow}>02 / Create account</p>
      <h1 className={styles.title}>Join your program&rsquo;s marketplace.</h1>
      <p className={styles.lede}>Use your school email so other students know you&rsquo;re one of them.</p>
      <div className={styles.ruler} aria-hidden="true" />
      <SignUpForm />
    </>
  );
}
