import "server-only";
import { apiRequest } from "@/model/api";

// user model => talks to the account service, routes follow the team backend's service/account/ACCOUNT.md
// password hashing happens in the backend, which also has the final say on validation
const ACCOUNT = "/api/v1/account";
const AUTH = `${ACCOUNT}/auth`;

export const User = {
    // profile: { email, password, firstName, lastName, school, program, startStudyYear, endStudyYear },
    // school and program are ids
    register(profile, forwardedFor) {
        return apiRequest(`${AUTH}/register`, { method: "POST", body: profile, forwardedFor });
    },

    // ACCOUNT.md has GET .../verify-email/:token; a POST keeps mail scanners that open links from using it up
    verifyEmail(token, forwardedFor) {
        return apiRequest(`${AUTH}/verify-email`, { method: "POST", body: { token }, forwardedFor });
    },

    // not in ACCOUNT.md yet, same /auth prefix
    resendVerification(email, forwardedFor) {
        return apiRequest(`${AUTH}/resend-verification`, { method: "POST", body: { email }, forwardedFor });
    },

    // backend returns { success, token, user } on success
    login(email, password, forwardedFor) {
        return apiRequest(`${AUTH}/login`, { method: "POST", body: { email, password }, forwardedFor });
    },

    // development only and not in ACCOUNT.md, the backend should 404 it outside development
    // backend returns { success, token, user } for its seeded dev account with this role
    devLogin(role) {
        return apiRequest(`${AUTH}/dev-login`, { method: "POST", body: { role } });
    },

    // not in ACCOUNT.md yet
    logout(token) {
        return apiRequest(`${AUTH}/logout`, { method: "POST", token });
    },

    // not in ACCOUNT.md yet
    forgotPassword(email, forwardedFor) {
        return apiRequest(`${AUTH}/forgot-password`, { method: "POST", body: { email }, forwardedFor });
    },

    // not in ACCOUNT.md yet
    resetPassword(token, password, forwardedFor) {
        return apiRequest(`${AUTH}/reset-password`, { method: "POST", body: { token, password }, forwardedFor });
    },

    // the signed-in user, { success, user }
    me(token) {
        return apiRequest(ACCOUNT, { token });
    },

    // edit your own profile, just the fields that change: firstName, lastName, program (id), startStudyYear,
    // endStudyYear, location ("" clears it), availability (seven days); { success, user }
    update(fields, token) {
        return apiRequest(ACCOUNT, { method: "POST", body: fields, token });
    },
};
