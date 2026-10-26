import "server-only";
import { refresh } from "next/cache";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";
import { requireUser } from "@/controller/session";
import { findProgram, studyYears } from "@/controller/program";
import { checkWeek } from "@/controller/availability";

const LOCATION_MAX = 100;

export async function getAccount(now) {
    const user = await requireUser();
    now ??= new Date();
    const years = studyYears(now);
    return {
        ...user,
        year: yearOfStudy(user, now),
        studyYearOptions: {
            start: withYear(years.start, user.startStudyYear).sort((a, b) => b - a),
            end: withYear(years.end, user.endStudyYear).sort((a, b) => a - b),
        },
    };
}

export function yearOfStudy({ startStudyYear, endStudyYear }, now = new Date()) {
    if (!startStudyYear) return null;
    const thisYear = now.getFullYear();
    const academicYear = now.getMonth() >= 8 ? thisYear : thisYear - 1;
    if (endStudyYear && (endStudyYear < thisYear || (endStudyYear === thisYear && now.getMonth() >= 8))) {
        return `Alumni, finished ${endStudyYear}`;
    }
    const year = academicYear - startStudyYear + 1;
    if (year < 1) return `Starting September ${startStudyYear}`;
    return `${ordinal(year)} year`;
}

export async function updateProfile(prevState, formData) {
    "use server";

    const user = await requireUser();
    const fields = {};
    const errors = {};
    const values = {};
    const has = (key) => formData.has(key);
    const text = (key) => String(formData.get(key) ?? "").trim();

    for (const [key, label] of [
        ["firstName", "first"],
        ["lastName", "last"],
    ]) {
        if (!has(key)) continue;
        values[key] = text(key);
        if (!values[key] || values[key].length > 50) errors[key] = `Enter your ${label} name (up to 50 characters).`;
        else fields[key] = values[key];
    }

    if (has("program") || has("programQuery")) {
        values.program = text("program") || text("programQuery");
        const program = findProgram(values.program);
        if (!program) errors.program = "Choose your program from the list.";
        else fields.program = program.id;
    }

    if (has("startStudyYear") || has("endStudyYear")) {
        const start = Number(formData.get("startStudyYear") ?? user.startStudyYear);
        const end = Number(formData.get("endStudyYear") ?? user.endStudyYear);
        values.startStudyYear = start;
        values.endStudyYear = end;
        if (!Number.isInteger(start) || start < 2000) errors.startStudyYear = "Choose the year you started.";
        else if (!Number.isInteger(end) || end < 2000) errors.endStudyYear = "Choose the year you expect to finish.";
        else if (end < start) errors.endStudyYear = "Finish can't be before you started.";
        else Object.assign(fields, { startStudyYear: start, endStudyYear: end });
    }

    if (has("location")) {
        values.location = text("location");
        if (values.location.length > LOCATION_MAX) errors.location = `Keep the location to ${LOCATION_MAX} characters.`;
        else fields.location = values.location;
    }

    if (Object.keys(errors).length) {
        return { status: "error", message: "Fix the highlighted fields.", errors, values };
    }
    if (!Object.keys(fields).length) return { status: "saved", message: "Nothing to change." };

    try {
        await User.update(fields, await Session.getToken());
    } catch (err) {
        return failure(err, values);
    }

    refresh();
    return { status: "saved", message: "Profile saved." };
}

export async function updateAvailability(prevState, formData) {
    "use server";

    await requireUser();
    let week;
    try {
        week = JSON.parse(String(formData.get("availability") ?? ""));
    } catch {
        return { status: "error", message: "Pick your times again, something went wrong reading them." };
    }

    const checked = checkWeek(week);
    const problems = Object.values(checked.errors);
    if (problems.length) return { status: "error", message: problems[0], errors: checked.errors };

    try {
        await User.update({ availability: checked.week }, await Session.getToken());
    } catch (err) {
        return failure(err);
    }

    refresh();
    return { status: "saved", message: "Availability saved." };
}

function failure(err, values = {}) {
    if (err instanceof ApiError && err.status === 404) {
        return { status: "error", message: "Profile changes aren't available yet. Check back soon.", values };
    }
    if (err instanceof ApiError) {
        return { status: "error", message: err.message, errors: err.errors, values };
    }
    console.error(err);
    return { status: "error", message: "Can't reach STEM Center right now. Try again in a moment.", values };
}

function withYear(years, year) {
    return year && !years.includes(year) ? [...years, year] : [...years];
}

function ordinal(n) {
    const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th");
    return `${n}${suffix}`;
}
