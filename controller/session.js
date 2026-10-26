import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { Program } from "@/model/program";
import { School } from "@/model/school";
import { ApiError } from "@/model/api";
import { normalizeWeek } from "@/controller/availability";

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
            program: programName(user.program),
            startStudyYear: user.startStudyYear ?? null,
            endStudyYear: user.endStudyYear ?? null,
            isAlumni: Boolean(user.isAlumni),
            roles: user.roles ?? [],
            school: schoolName(user.school),
            location: user.location ?? null,
            availability: normalizeWeek(user.availability),
        };
    } catch (err) {
        // 401 => expired, or revoked by a logout elsewhere
        // 404 => the account is gone, or the cookie is from a backend that no longer has this route
        if (err instanceof ApiError && (err.status === 401 || err.status === 404)) return null;
        throw err;
    }
});

// member pages => the signed-in user, or off to sign in
// returnTo => where sign-in sends them back to (a shared listing link), otherwise home
export async function requireUser(returnTo) {
    const user = await getCurrentUser();
    if (!user) redirect(returnTo ? `/sign-in?${new URLSearchParams({ next: returnTo })}` : "/sign-in");
    return user;
}

// ?next= from a sign-in link => a path on this site to go back to, or null; never another site ("//evil.example", "https://…")
export function safeReturnPath(next) {
    const path = String(next ?? "");
    return /^\/(?![/\\])/.test(path) ? path : null;
}

// school is a reference: populated => { name }, otherwise its id from the school bank
function schoolName(school) {
    if (!school) return null;
    if (typeof school === "object") return school.name ?? null;
    return School.findById(school)?.name ?? null;
}

// program is a reference: populated => { name }, otherwise the id sign-up sent from the program bank
function programName(program) {
    if (!program) return null;
    if (typeof program === "object") return program.label ?? program.name ?? null;
    return Program.findById(program)?.label ?? null;
}
