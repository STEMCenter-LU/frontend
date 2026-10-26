"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./site.module.css";

// marks the page the member is on, for screen readers and the underline
export default function NavLink({ href, children }) {
  const current = usePathname() === href;
  return (
    <Link href={href} className={styles.navLink} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}
