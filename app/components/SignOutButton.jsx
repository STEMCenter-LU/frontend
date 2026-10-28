"use client"; // needs onClick, so this runs in the browser

import { useRouter } from "next/navigation";
import { button } from "@/app/util/styles";

// drops the authToken cookie through /api/auth/logout, then goes back to the login page
export default function SignOutButton() {
    const router = useRouter();

    async function signOut() {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh(); // re-render server components so they see the cookie is gone
    }

    return <button type="button" onClick={signOut} className={button.Dark}>Sign out</button>;
}
