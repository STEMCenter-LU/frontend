import "server-only";
import { cache } from "react";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

// session controller => the signed-in user for views, or null
// reads the request cookie, so callers must sit behind <Suspense> (Cache Components)
export const getCurrentUser = cache(async () => {
    const token = await Session.getToken();
    if (!token) return null;

    try {
        const { user } = await User.me(token);
        // only what views need, never the token
        return {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            program: user.program,
            year: user.year,
            role: user.role,
            school: user.school?.name ?? null,
        };
    } catch (err) {
        // expired, or revoked by a logout elsewhere
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
    }
});
