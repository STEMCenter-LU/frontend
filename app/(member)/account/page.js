import { Suspense } from "react";
import { getAccount, updateAvailability, updateProfile } from "@/controller/account";
import AccountProfile from "@/app/_components/AccountProfile";
import styles from "../member.module.css";

export const metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <h1 className={styles.title}>Account</h1>
      <p className={styles.description}>Your profile and when you&rsquo;re free to meet.</p>
      {/* reads the session cookie => streams in */}
      <Suspense fallback={<div className={styles.placeholder} />}>
        <AccountDetails />
      </Suspense>
    </>
  );
}

async function AccountDetails() {
  return <AccountProfile account={await getAccount()} actions={{ updateProfile, updateAvailability }} />;
}
