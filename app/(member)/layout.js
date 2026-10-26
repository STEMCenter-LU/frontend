import SiteHeader from "@/app/_components/SiteHeader";
import site from "@/app/_components/site.module.css";
import styles from "./member.module.css";

// signed-in pages: each one checks the session itself, behind its own <Suspense>
export default function MemberLayout({ children }) {
  return (
    <div className={site.page}>
      <SiteHeader />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
