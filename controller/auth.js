"use server";

import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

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

    redirect("/");
}

export async function signUp(prevState, formData) {
    const values = {
        email: String(formData.get("email") ?? "").trim(),
        firstName: String(formData.get("firstName") ?? "").trim(),
        lastName: String(formData.get("lastName") ?? "").trim(),
        program: String(formData.get("program") ?? "").trim(),
        year: Number(formData.get("year")),
    };

    try {
        const { message } = await User.register(
            { ...values, password: String(formData.get("password") ?? "") },
            await clientIp()
        );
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
    try {
        await User.resetPassword(
            String(formData.get("token") ?? ""),
            String(formData.get("password") ?? ""),
            await clientIp()
        );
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
