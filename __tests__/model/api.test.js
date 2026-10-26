import { afterEach, describe, expect, test, vi } from "vitest";
import { ApiError, apiRequest } from "@/model/api";

function mockFetch(status, body) {
  const fetch = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllEnvs());

describe("apiRequest", () => {
  test("sends JSON to the backend with the auth and forwarding headers", async () => {
    const fetch = mockFetch(200, { ok: true });

    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: { email: "a@lakeheadu.ca" },
      token: "jwt",
      forwardedFor: "203.0.113.7",
    });

    expect(data).toEqual({ ok: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("http://api.test/auth/login");
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"email":"a@lakeheadu.ca"}');
    expect(init.headers).toMatchObject({
      "Content-Type": "application/json",
      Authorization: "Bearer jwt",
      "X-Forwarded-For": "203.0.113.7",
    });
  });

  test("leaves out the body and optional headers on a plain GET", async () => {
    const fetch = mockFetch(200, {});
    await apiRequest("/users/me");

    const [, init] = fetch.mock.calls[0];
    expect(init.method).toBe("GET");
    expect(init.body).toBeUndefined();
    expect(init.headers).toEqual({ Accept: "application/json" });
  });

  test("gives up on a backend that doesn't answer", async () => {
    const fetch = mockFetch(200, {});
    await apiRequest("/users/me");
    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  test("returns null for 204 No Content", async () => {
    mockFetch(204);
    expect(await apiRequest("/auth/logout", { method: "POST" })).toBeNull();
  });

  test("throws ApiError with the backend's status, field errors and code", async () => {
    mockFetch(403, { message: "Confirm your email", code: "EMAIL_UNVERIFIED", errors: { email: "nope" } });

    const err = await apiRequest("/auth/login").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      message: "Confirm your email",
      status: 403,
      code: "EMAIL_UNVERIFIED",
      errors: { email: "nope" },
    });
  });

  test("falls back to the status text when the error body isn't JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 502, statusText: "Bad Gateway" })));

    const err = await apiRequest("/health").catch((e) => e);
    expect(err).toMatchObject({ message: "Bad Gateway", status: 502, errors: {} });
  });

  test("fails loudly when API_URL isn't configured", async () => {
    vi.resetModules();
    vi.stubEnv("API_URL", "");
    const { apiRequest: unconfigured } = await import("@/model/api");
    await expect(unconfigured("/health")).rejects.toThrow("API_URL is not set");
  });
});
