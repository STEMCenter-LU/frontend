import "server-only";

const API_URL = process.env.API_URL;
const TIMEOUT_MS = 10_000;

export class ApiError extends Error {
    constructor(message, status, { errors, code } = {}) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.errors = errors ?? {};
        this.code = code;
    }
}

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

    const data = res.status === 204 ? null : await res.json().catch(() => null);

    if (!res.ok) {
        throw new ApiError(data?.message ?? res.statusText, res.status, data ?? {});
    }

    return data;
}
