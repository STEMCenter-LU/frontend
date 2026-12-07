"use client"; // uses useState and handles form events, so this runs in the browser

import { useState } from "react";
import Link from "next/link";
import { errorMessage } from "@/app/util/errors";

// new password form. takes the token from the reset link (?token=...) as a prop, it can also be typed in
// POSTs { token, newPassword } to /api/auth/reset-password
export default function ResetPasswordForm({ token: tokenFromUrl }) {
    // state vars, the token starts as the one from the link
    const [token, setToken] = useState(tokenFromUrl || "");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    // key/val dictionary of validation errors in the form, plus one error from the service
    const [errors, setErrors] = useState({});
    const [error, setError] = useState(null);
    const [done, setDone] = useState(false);

    // form validation, true when there are no errors
    function validate() {
        const newErrors = {};

        if (!token.trim()) newErrors.token = "The reset code cannot be left blank";
        if (!password) newErrors.password = "The new password cannot be left blank";
        if (password !== confirmPassword) newErrors.confirmPassword = "Passwords don't match";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError(null);
        if (!validate()) return;

        const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: token.trim(), newPassword: password })
        });
        if (!res.ok) return setError(await errorMessage(res));

        setDone(true);
    }

    if (done) {
        return (
            <div className="flex flex-col gap-4 max-w-md">
                <p>Your password has been reset.</p>
                <Link className="bg-primary text-on-primary rounded p-2 text-center" href="/login">Sign in</Link>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
            <div className="flex flex-col gap-1">
                <label htmlFor="Token">Reset code</label>
                <input id="Token" className="border rounded p-2" value={token} onChange={e => setToken(e.target.value)} type="text" placeholder="Code from the reset email" />
                {errors.token && <p className="text-danger">{errors.token}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="Password">New password</label>
                <input id="Password" className="border rounded p-2" value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="New password" />
                {errors.password && <p className="text-danger">{errors.password}</p>}
            </div>
            <div className="flex flex-col gap-1">
                <label htmlFor="ConfirmPassword">Confirm new password</label>
                <input id="ConfirmPassword" className="border rounded p-2" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} type="password" placeholder="Confirm new password" />
                {errors.confirmPassword && <p className="text-danger">{errors.confirmPassword}</p>}
            </div>

            {error && <p className="text-danger">{error}</p>}

            <button className="bg-primary text-on-primary rounded p-2" type="submit">Reset password</button>
            <Link className="text-primary underline" href="/forgot-password">Need a new code?</Link>
        </form>
    );
}