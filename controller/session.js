import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { Program } from "@/model/program";
import { School } from "@/model/school";
import { ApiError } from "@/model/api";
import { normalizeWeek } from "@/controller/availability";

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
        if (err instanceof ApiError && (err.status === 401 || err.status === 404)) return null;
        throw err;
    }
});

export async function requireUser(returnTo) {
    const user = await getCurrentUser();
    if (!user) redirect(returnTo ? `/sign-in?${new URLSearchParams({ next: returnTo })}` : "/sign-in");
    return user;
}

export function safeReturnPath(next) {
    const path = String(next ?? "");
    return /^\/(?![/\\])/.test(path) ? path : null;
}

function schoolName(school) {
    if (!school) return null;
    if (typeof school === "object") return school.name ?? null;
    return School.findById(school)?.name ?? null;
}

function programName(program) {
    if (!program) return null;
    if (typeof program === "object") return program.label ?? program.name ?? null;
    return Program.findById(program)?.label ?? null;
}
