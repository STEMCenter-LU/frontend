"use server";

import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { School } from "@/model/school";
import { ApiError } from "@/model/api";
import { checkPassword } from "@/controller/password";
import { findProgram, studyYears } from "@/controller/program";
import { safeReturnPath } from "@/controller/session";

// auth controller => server actions the auth views submit to with useActionState
// every action returns { status, message, errors, values } for the view to render

export async function signIn(prevState, formData) {
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
        const { token } = await User.login(email, password, await clientIp());
        await Session.setToken(token);
    } catch (err) {
        if (err instanceof ApiError && err.code === "EMAIL_UNVERIFIED") {
            return { status: "unverified", message: err.message, values: { email } };
        }
        return failure(err, { email });
    }

    // back to the page that sent them to sign in (a shared listing link), otherwise home
    redirect(safeReturnPath(formData.get("next")) ?? "/");
}

// development only: signs in as the backend's seeded Computer Science student for the chosen role, no account needed
// the buttons only render under `next dev`, this check stops a hand-made POST to the action in any other build
export async function devSignIn(prevState, formData) {
    if (process.env.NODE_ENV !== "development") {
        throw new Error("Dev sign-in is only available in development");
    }

    try {
        const { token } = await User.devLogin(String(formData.get("role") ?? "student"));
        await Session.setToken(token);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            return { status: "error", message: "Dev sign-in is off: the account service has no dev-login route running." };
        }
        return failure(err);
    }

    redirect(safeReturnPath(formData.get("next")) ?? "/");
}

export async function signUp(prevState, formData) {
    // programQuery is the search box's own text, used when a submit lands before the picker hydrates
    const typedProgram = String(formData.get("program") || formData.get("programQuery") || "").trim();
    const program = findProgram(typedProgram);
    // values go back to the form, so program stays the label the student sees
    const values = {
        email: String(formData.get("email") ?? "").trim(),
        firstName: String(formData.get("firstName") ?? "").trim(),
        lastName: String(formData.get("lastName") ?? "").trim(),
        program: program?.label ?? typedProgram,
        startStudyYear: Number(formData.get("startStudyYear")),
        endStudyYear: Number(formData.get("endStudyYear")),
    };

    // only listed schools and programs, years from the pickers, and passwords that meet the rules are sent on
    const school = School.findByEmail(values.email);
    const years = studyYears();
    const password = String(formData.get("password") ?? "");
    const errors = {};
    if (!school) errors.email = "Use your school email, e.g. name@lakeheadu.ca.";
    if (!program) errors.program = "Choose your program from the list.";
    if (!years.start.includes(values.startStudyYear)) errors.startStudyYear = "Choose the year you started.";
    if (!years.end.includes(values.endStudyYear)) errors.endStudyYear = "Choose the year you expect to finish.";
    else if (values.endStudyYear < values.startStudyYear) errors.endStudyYear = "Finish can't be before you started.";
    const passwordError = checkPassword(password);
    if (passwordError) errors.password = passwordError;
    if (Object.keys(errors).length) {
        return { status: "error", message: Object.values(errors)[0], errors, values };
    }

    // ACCOUNT.md's register body, school and program as ids
    const profile = { ...values, school: school.id, program: program.id, password };
    try {
        const { message } = await User.register(profile, await clientIp());
        return { status: "sent", message, values };
    } catch (err) {
        return failure(err, values);
    }
}

export async function signOut() {
    const token = await Session.getToken();
    if (token) {
        // revoke on the backend too, a copied token stops working
        await User.logout(token).catch(() => {});
    }
    await Session.clear();
    redirect("/sign-in");
}

// confirmed with a button press, not on page load, so mail scanners that open links can't use up the token
export async function confirmEmail(prevState, formData) {
    try {
        const { message } = await User.verifyEmail(String(formData.get("token") ?? ""), await clientIp());
        return { status: "done", message };
    } catch (err) {
        return failure(err);
    }
}

export async function resendVerification(prevState, formData) {
    const email = String(formData.get("email") ?? "").trim();
    try {
        const { message } = await User.resendVerification(email, await clientIp());
        return { status: "sent", message, values: { email } };
    } catch (err) {
        return failure(err, { email });
    }
}

export async function forgotPassword(prevState, formData) {
    const email = String(formData.get("email") ?? "").trim();
    try {
        const { message } = await User.forgotPassword(email, await clientIp());
        return { status: "sent", message, values: { email } };
    } catch (err) {
        return failure(err, { email });
    }
}

export async function resetPassword(prevState, formData) {
    const password = String(formData.get("password") ?? "");
    const passwordError = checkPassword(password);
    if (passwordError) {
        return { status: "error", message: passwordError, errors: { password: passwordError } };
    }

    try {
        await User.resetPassword(String(formData.get("token") ?? ""), password, await clientIp());
    } catch (err) {
        return failure(err);
    }

    redirect("/sign-in?reset=1");
}

async function clientIp() {
    const h = await headers();
    return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || undefined;
}

function failure(err, values = {}) {
    if (err instanceof ApiError) {
        return { status: "error", message: err.message, errors: err.errors, values };
    }
    console.error(err);
    return { status: "error", message: "Can't reach STEM Center right now. Try again in a moment.", values };
}
