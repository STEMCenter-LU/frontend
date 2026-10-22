import "server-only";
import { cookies } from "next/headers";

const COOKIE = process.env.NODE_ENV === "production" ? "__Host-session" : "session";

export const Session = {
    async getToken() {
        return (await cookies()).get(COOKIE)?.value ?? null;
    },

    async setToken(token) {
        (await cookies()).set(COOKIE, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        });
    },

    async clear() {
        (await cookies()).delete(COOKIE);
    },
};
