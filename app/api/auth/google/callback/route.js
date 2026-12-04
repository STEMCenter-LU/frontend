import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import * as client from 'openid-client';
import { googleConfig, GOOGLE_ALLOWED_DOMAIN, GOOGLE_STATE_COOKIE, GOOGLE_VERIFIER_COOKIE } from '@/app/util/google';

// GET: /api/auth/google/callback?code=...&state=... => Google sends the user back here after the consent screen
// failures go back to /login?error=google_cancelled | google_domain | google_failed, the login page shows the message
export async function GET(req) {
    // read and drop the one-time cookies from /api/auth/google
    const cookieStore = await cookies();
    const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
    const codeVerifier = cookieStore.get(GOOGLE_VERIFIER_COOKIE)?.value;
    cookieStore.delete(GOOGLE_STATE_COOKIE);
    cookieStore.delete(GOOGLE_VERIFIER_COOKIE);

    // no cookies = this request didn't start from our /api/auth/google (or took longer than 10 min)
    if (!expectedState || !codeVerifier) {
        console.log('Google login error: missing state / code verifier cookie');
        redirect('/login?error=google_failed');
    }

    // checks state + PKCE, trades the code for tokens and validates the ID token claims (issuer, audience, expiry).
    // redirect throws, so it stays outside the try
    let idToken = null;
    let errorCode = 'google_failed';
    try {
        const config = await googleConfig();
        const tokens = await client.authorizationCodeGrant(
            config,
            new URL(req.url),
            { pkceCodeVerifier: codeVerifier, expectedState, idTokenExpected: true },
            undefined,
            { redirectUri: process.env.GOOGLE_REDIRECT_URI } // must match the redirect_uri sent in /api/auth/google
        );
        idToken = tokens.id_token;

        // hd is only a hint in the url, so check what Google signed. email domain covers a missing hd
        const claims = tokens.claims();
        const domain = claims.email.toLowerCase().split("@")[1];
        if (claims.hd !== GOOGLE_ALLOWED_DOMAIN || domain !== GOOGLE_ALLOWED_DOMAIN) {
            idToken = null;
            errorCode = 'google_domain';
        }
    } catch (err) {
        // user pressed cancel on Google's screen
        if (err instanceof client.AuthorizationResponseError && err.error === 'access_denied') errorCode = 'google_cancelled';
        else console.log(`Google login error: ${err.error ?? err.code ?? err.message}`);
    }
    if (!idToken) redirect(`/login?error=${errorCode}`);

    // the account service verifies the ID token, finds/creates the user and returns { id, token } like the password login
    let res;
    try {
        res = await fetch(`${process.env.ACCOUNT_SERVICE_URL}/api/v1/account/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken })
        });
    } catch (err) {
        console.log(`Google login error: account service unreachable at ${process.env.ACCOUNT_SERVICE_URL} (${err.cause?.code ?? err.message})`);
    }
    if (!res?.ok) {
        if (res) console.log(`Google login error: ${await res.text()}`);
        // the account service answers 403 when the account isn't from the allowed domain
        redirect(`/login?error=${res?.status === 403 ? 'google_domain' : 'google_failed'}`);
    }

    // same authToken cookie as /api/auth/login
    const { token, created } = await res.json();
    cookieStore.set('authToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 // matches the 1h jwt expiry
    });

    // new accounts have no study years yet, so send them to the profile to fill them in
    redirect(created ? '/profile' : '/');
}
