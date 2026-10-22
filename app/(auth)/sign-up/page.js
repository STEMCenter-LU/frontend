import { SignUpForm } from "../../_components/forms";
import styles from "../../_components/auth.module.css";

export const metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <h1 className={styles.title}>Create an account</h1>
      <SignUpForm />
    </>
  );
}
