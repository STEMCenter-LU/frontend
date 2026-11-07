"use client"; // uses useState and handles form events, so this runs in the browser

import { useState } from "react";
import Link from "next/link";
import { errorMessage } from "@/app/util/errors";

// asks for the account email, POSTs it to /api/auth/forgot-password so the account service emails a reset token
export default function ForgotPasswordForm() {
    const [email, setEmail] = useState("");
    const [error, setError] = useState(null);
    const [sent, setSent] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError(null);

        const res = await fetch("/api/auth/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
        });
        if (!res.ok) return setError(await errorMessage(res));

        setSent(true);
    }

    // same message whether or not the email has an account, so the form can't be used to look up accounts
    if (sent) {
        return (
            <div className="flex flex-col gap-4 max-w-md">
                <p>If an account exists for {email}, a password reset email is on its way.</p>
                <Link className="text-blue-600 underline" href="/reset-password">I have a reset code</Link>
                <Link className="text-blue-600 underline" href="/login">Back to sign in</Link>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
            <p className="text-sm text-zinc-500">Enter your account email and we&apos;ll send you a code to reset your password.</p>
            <div className="flex flex-col gap-1">
                <label htmlFor="Email">Email</label>
                <input id="Email" className="border rounded p-2" value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Email" required />
            </div>

            {error && <p className="text-red-600">{error}</p>}

            <button className="bg-blue-600 text-white rounded p-2" type="submit">Send reset email</button>
            <Link className="text-blue-600 underline" href="/login">Back to sign in</Link>
        </form>
    );
}
