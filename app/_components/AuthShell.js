import Link from "next/link";
import styles from "./auth.module.css";

export default function AuthShell({ children }) {
  return (
    <>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          STEM Center
        </Link>
      </header>
      <main className={styles.main}>{children}</main>
    </>
  );
}
