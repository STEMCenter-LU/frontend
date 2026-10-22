import "server-only";
import { apiRequest } from "@/model/api";

// user model => talks to the backend's /auth and /users endpoints
// password hashing and validation happen in the backend, never here
export const User = {
    register(profile, forwardedFor) {
        return apiRequest("/auth/register", { method: "POST", body: profile, forwardedFor });
    },

    verifyEmail(token, forwardedFor) {
        return apiRequest("/auth/verify-email", { method: "POST", body: { token }, forwardedFor });
    },

    resendVerification(email, forwardedFor) {
        return apiRequest("/auth/resend-verification", { method: "POST", body: { email }, forwardedFor });
    },

    // backend returns { token, user } on success
    login(email, password, forwardedFor) {
        return apiRequest("/auth/login", { method: "POST", body: { email, password }, forwardedFor });
    },

    logout(token) {
        return apiRequest("/auth/logout", { method: "POST", token });
    },

    forgotPassword(email, forwardedFor) {
        return apiRequest("/auth/forgot-password", { method: "POST", body: { email }, forwardedFor });
    },

    resetPassword(token, password, forwardedFor) {
        return apiRequest("/auth/reset-password", { method: "POST", body: { token, password }, forwardedFor });
    },

    me(token) {
        return apiRequest("/users/me", { token });
    },
};
