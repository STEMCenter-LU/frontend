"use client"; // uses useState and handles form events, so this runs in the browser

// /login => sign in / sign up form
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { OnBoardingEnum } from "@/app/util/enum";



// services send errors as { error: "..." }, show just the message (or the raw text if it isn't json)
async function errorMessage (res) {
    // empty body (e.g. a crashed route) still needs a message, or nothing shows on the page
    const text = (await res.text()) || `Something went wrong (${res.status})`;
    try { return JSON.parse(text).error ?? text; } catch { return text; }
}

// /api/auth/google/callback sends failures back as /login?error=google_...
// reads the url, so it sits in its own Suspense (cacheComponents is on) and the rest of the page stays static
function GoogleError () {
    const code = useSearchParams().get("error");
    if (!code) return null;
    return <p>{code === "google_cancelled" ? "Google sign in was cancelled" : "Couldn't sign in with Google"}</p>;
}

export default function SignInLayout () {
    const router = useRouter();
    const [onBoarding, setOnBoarding] = useState(OnBoardingEnum.SignIn);

    // controlled inputs start as "" (not null), or React warns about uncontrolled -> controlled
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [confirmPassword, setConfirmPassword] = useState("");

    const [program, setProgram] = useState("");
    const [year, setYear] = useState("");

    const [error, setError] = useState(null);



    //State Flipper
    function onBoardingChange () {
        setError(null);
        setOnBoarding(
            onBoarding === OnBoardingEnum.SignIn ?
                OnBoardingEnum.SignUp : //True
                OnBoardingEnum.SignIn   //False
        );
    }

    async function onSubmit (e) {
        e.preventDefault();
        setError(null);

        if (onBoarding === OnBoardingEnum.SignUp) {
            if (password !== confirmPassword) return setError("Passwords don't match");

            // create the account first, then fall through to sign in with the same credentials
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, program, year })
            });
            if (!res.ok) return setError(await errorMessage(res));
        }

        // sign in: /api/auth/login saves the jwt in the authToken cookie
        const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        if (!res.ok) return setError(await errorMessage(res));

        router.push("/");
        router.refresh(); // re-render server components so they see the new cookie
    }

    return (
        <>
            <h3>{onBoarding} for the STEM center</h3>
            <form onSubmit={onSubmit}>
                <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Email" required />
                <input value={password} onChange={e => setPassword(e.target.value)} type="password" placeholder="Password" required />

                {
                    onBoarding === OnBoardingEnum.SignUp && <>
                            <input value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} type="password" placeholder="Confirm password" required />
                            <br />
                            <div>
                                <input value={program} onChange={e => setProgram(e.target.value)} type="text" placeholder="Program" />
                                <input value={year} onChange={e => setYear(e.target.value)} type="text" placeholder="Year" />
                            </div>
                        </>
                }

                {error && <p>{error}</p>}

                <button type="submit">{onBoarding}</button>
            </form>

            <br />
            {/* plain <a> (not Link): /api/auth/google is a route handler that redirects to Google, not a page */}
            <a href="/api/auth/google">Continue with Google</a>
            <Suspense fallback={null}>
                <GoogleError />
            </Suspense>
            <br />

            {/* type="button" so it doesn't submit the form */}
            <button type="button" onClick={onBoardingChange}>
                {onBoarding === OnBoardingEnum.SignIn ? "Need an account? Sign up" : "Have an account? Sign in"}
            </button>
        </>
    )
}
