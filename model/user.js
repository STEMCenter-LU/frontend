import "server-only";
import { apiRequest } from "@/model/api";

const ACCOUNT = "/api/v1/account";
const AUTH = `${ACCOUNT}/auth`;

export const User = {
    register(profile, forwardedFor) {
        return apiRequest(`${AUTH}/register`, { method: "POST", body: profile, forwardedFor });
    },

    verifyEmail(token, forwardedFor) {
        return apiRequest(`${AUTH}/verify-email`, { method: "POST", body: { token }, forwardedFor });
    },

    resendVerification(email, forwardedFor) {
        return apiRequest(`${AUTH}/resend-verification`, { method: "POST", body: { email }, forwardedFor });
    },

    login(email, password, forwardedFor) {
        return apiRequest(`${AUTH}/login`, { method: "POST", body: { email, password }, forwardedFor });
    },

    devLogin(role) {
        return apiRequest(`${AUTH}/dev-login`, { method: "POST", body: { role } });
    },

    logout(token) {
        return apiRequest(`${AUTH}/logout`, { method: "POST", token });
    },

    forgotPassword(email, forwardedFor) {
        return apiRequest(`${AUTH}/forgot-password`, { method: "POST", body: { email }, forwardedFor });
    },

    resetPassword(token, password, forwardedFor) {
        return apiRequest(`${AUTH}/reset-password`, { method: "POST", body: { token, password }, forwardedFor });
    },

    me(token) {
        return apiRequest(ACCOUNT, { token });
    },

    update(fields, token) {
        return apiRequest(ACCOUNT, { method: "POST", body: fields, token });
    },
};
