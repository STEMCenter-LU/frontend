import "server-only";
import { cache } from "react";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

export const getCurrentUser = cache(async () => {
    const token = await Session.getToken();
    if (!token) return null;

    try {
        const { user } = await User.me(token);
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
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
    }
});
