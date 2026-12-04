// server only: Google SSO through openid-client (https://github.com/panva/openid-client)
//   1. GET /api/auth/google          => make state + PKCE verifier, save them in short-lived cookies, redirect to Google
//   2. GET /api/auth/google/callback => authorizationCodeGrant checks state + PKCE + ID token claims, then the ID token goes to the account service
// config lives in .env.local: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI
// GOOGLE_REDIRECT_URI must exactly match an "Authorized redirect URI" on the OAuth client in Google Cloud Console
import * as client from "openid-client";

// openid gives us the ID token, email/profile add the user's email and name to it
export const GOOGLE_SCOPES = "openid email profile";

// only this Google Workspace domain can sign in (the account service checks it again)
export const GOOGLE_ALLOWED_DOMAIN = process.env.GOOGLE_ALLOWED_DOMAIN || "lakeheadu.ca";

// cookies that carry state + code verifier from /api/auth/google to the callback
export const GOOGLE_STATE_COOKIE = "googleOAuthState";
export const GOOGLE_VERIFIER_COOKIE = "googleCodeVerifier";

// discovery reads Google's endpoints from https://accounts.google.com/.well-known/openid-configuration.
// cached so it runs once per server start, cleared on failure so the next request retries
let configPromise;
export function googleConfig() {
    configPromise ??= client.discovery(
        new URL("https://accounts.google.com"),
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET
    ).catch((err) => {
        configPromise = undefined;
        throw err;
    });
    return configPromise;
}
