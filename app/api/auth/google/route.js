import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import * as client from 'openid-client';
import { googleConfig, GOOGLE_ALLOWED_DOMAIN, GOOGLE_SCOPES, GOOGLE_STATE_COOKIE, GOOGLE_VERIFIER_COOKIE } from '@/app/util/google';

// GET: /api/auth/google => start Google sign in, sends the user to Google's consent screen
export async function GET() {
    // redirect throws, so it stays outside the try
    let config;
    try {
        config = await googleConfig();
    } catch (err) {
        console.log(`Google login error: discovery failed (${err.cause?.code ?? err.message})`);
    }
    if (!config) redirect('/login?error=google_failed');

    // new every time: state stops CSRF (the callback must send the same value back), the verifier is for PKCE
    const state = client.randomState();
    const codeVerifier = client.randomPKCECodeVerifier();
    const url = client.buildAuthorizationUrl(config, {
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        scope: GOOGLE_SCOPES,
        code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
        code_challenge_method: 'S256',
        state,
        hd: GOOGLE_ALLOWED_DOMAIN // hint so Google's picker only shows Lakehead accounts, the callback checks it again
    });

    // keep both until the callback. lax (not strict) so the cookies survive the redirect back from Google
    const cookieStore = await cookies();
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 10 // 10 min to finish signing in
    };
    cookieStore.set(GOOGLE_STATE_COOKIE, state, options);
    cookieStore.set(GOOGLE_VERIFIER_COOKIE, codeVerifier, options);

    redirect(url.href);
}
