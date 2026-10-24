import "server-only";

// base URL of the separate backend, set API_URL in .env.local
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
export async function apiRequest(path, { method = "GET", body, token, forwardedFor } = {}) {
    if (!API_URL) {
        throw new Error("API_URL is not set");
    }

    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;

    const res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    // 204 No Content => nothing to parse
    const data = res.status === 204 ? null : await res.json().catch(() => null);

    if (!res.ok) {
        throw new ApiError(data?.message ?? res.statusText, res.status, data ?? {});
    }

    return data;
}
