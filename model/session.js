import "server-only";
import { cookies } from "next/headers";

// the backend's JWT lives in an httpOnly cookie on this site, the browser never sees it in JS
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-session" : "session";

export const Session = {
    async getToken() {
        return (await cookies()).get(COOKIE)?.value ?? null;
    },

    // no maxAge/expires => cleared when the browser closes, the JWT's own expiry caps it server-side
    async setToken(token) {
        (await cookies()).set(COOKIE, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            // lax so following an email link back to the site still sends it
            sameSite: "lax",
            path: "/",
        });
    },

    async clear() {
        (await cookies()).delete(COOKIE);
    },
};
