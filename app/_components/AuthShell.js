import Link from "next/link";
import Mark from "./Mark";
import Gauge from "./Gauge";
import styles from "./auth.module.css";

export default function AuthShell({ children }) {
  return (
    <div className={styles.shell}>
      <main className={styles.formSide}>
        <header className={styles.topbar}>
          <Link href="/" className={styles.brand}>
            <Mark className={styles.mark} />
            STEM Center
          </Link>
        </header>
        <div className={styles.formWrap}>{children}</div>
        <footer className={styles.foot}>For Lakehead students · Thunder Bay, ON</footer>
      </main>

      <aside className={styles.panel}>
        <div className={styles.panelMeta}>
          <span>Fig. 01</span>
          <span>Pass it down</span>
        </div>
        <Gauge />
        <div className={styles.panelCopy}>
          <p className={styles.eyebrow}>Student marketplace</p>
          <p className={styles.panelHeading}>
            The kit you need for first year is sitting in a fourth-year&rsquo;s closet.
          </p>
          <p className={styles.panelBody}>
            Buy and sell textbooks, lab equipment and tutoring with students in your program.
          </p>
          <ul className={styles.categories}>
            <li>Books</li>
            <li>Equipment</li>
            <li>Tutoring</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
