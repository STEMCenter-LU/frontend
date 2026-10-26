"use client";

import { useState } from "react";
import styles from "@/app/(member)/member.module.css";

// copies the listing's own link (/listings/<id>), for sharing with another student
export default function CopyLink({ path }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked (e.g. not a secure context): nothing to do, the address bar has the link
    }
  }

  return (
    <button type="button" className={styles.button} onClick={copy}>
      <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
    </button>
  );
}
