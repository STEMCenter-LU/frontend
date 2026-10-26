import "server-only";

// base URL of the separate backend's account service, set API_URL in .env.local
// models for other services pass their own baseUrl (e.g. LISTING_API_URL)
const API_URL = process.env.API_URL;
// a backend that hangs fails the request instead of leaving the form spinning forever
const TIMEOUT_MS = 10_000;

// error carrying the backend's HTTP status so controllers can react to it (e.g. 404),
// plus per-field messages and a machine-readable code when the backend sends them
export class ApiError extends Error {
    constructor(message, status, { errors, code } = {}) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.errors = errors ?? {};
        this.code = code;
    }
}

// shared request helper, every model goes through this to reach the backend
// forwardedFor => visitor IP, so the backend's rate limits apply per visitor and not to this server
export async function apiRequest(path, { method = "GET", body, token, forwardedFor, baseUrl = API_URL } = {}) {
    if (!baseUrl) {
        throw new Error("API_URL is not set");
    }

    // FormData (a photo upload) => fetch sets the multipart Content-Type and boundary itself
    const multipart = body instanceof FormData;
    const headers = { Accept: "application/json" };
    if (body !== undefined && !multipart) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;

    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: multipart ? body : body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    // 204 No Content => nothing to parse
    const data = res.status === 204 ? null : await res.json().catch(() => null);

    if (!res.ok) {
        // account service: { success: false, message }, or { error } from its catch-all 500
        throw new ApiError(data?.message ?? data?.error ?? res.statusText, res.status, data ?? {});
    }

    return data;
}

// the raw response for a file the backend serves (a listing photo), ApiError when it isn't there
export async function apiFile(path, { token, baseUrl = API_URL } = {}) {
    if (!baseUrl) {
        throw new Error("API_URL is not set");
    }

    const res = await fetch(`${baseUrl}${path}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new ApiError(data?.message ?? res.statusText, res.status, data ?? {});
    }
    return res;
}
