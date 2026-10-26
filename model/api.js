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

export async function apiRequest(path, { method = "GET", body, token, forwardedFor, baseUrl = API_URL } = {}) {
    if (!baseUrl) {
        throw new Error("API_URL is not set");
    }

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

    const data = res.status === 204 ? null : await res.json().catch(() => null);

    if (!res.ok) {
        throw new ApiError(data?.message ?? data?.error ?? res.statusText, res.status, data ?? {});
    }

    return data;
}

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
