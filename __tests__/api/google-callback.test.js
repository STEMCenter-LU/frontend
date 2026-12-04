import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import * as client from "openid-client";
import { GET } from "../../app/api/auth/google/callback/route.js";
import { ACCOUNT_SERVICE, jsonResponse, textResponse } from "../http.js";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
// redirect throws in Next, so the mock throws the target and the tests catch it
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url) => { throw new Error(`redirect:${url}`); }),
}));
vi.mock("openid-client", () => ({
  authorizationCodeGrant: vi.fn(),
  AuthorizationResponseError: class extends Error {},
}));
vi.mock("../../app/util/google.js", () => ({
  googleConfig: vi.fn(async () => ({})),
  GOOGLE_ALLOWED_DOMAIN: "lakeheadu.ca",
  GOOGLE_STATE_COOKIE: "state",
  GOOGLE_VERIFIER_COOKIE: "verifier",
}));

const goodClaims = { email: "sam@lakeheadu.ca", hd: "lakeheadu.ca" };
let cookieStore;

// runs the callback and gives back where it redirected to
async function redirectedTo() {
  try {
    await GET(new Request("http://localhost/api/auth/google/callback?code=c&state=s"));
  } catch (err) {
    return err.message.replace("redirect:", "");
  }
}

function googleReturns(claims) {
  client.authorizationCodeGrant.mockResolvedValue({ id_token: "id-token", claims: () => claims });
}

beforeEach(() => {
  cookieStore = { get: vi.fn((name) => ({ value: name })), delete: vi.fn(), set: vi.fn() };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("google callback", () => {
  test("rejects an account outside the allowed domain", async () => {
    googleReturns({ email: "someone@gmail.com" });

    expect(await redirectedTo()).toBe("/login?error=google_domain");
    expect(fetch).not.toHaveBeenCalled();
  });

  test("rejects a matching email without the lakehead hd claim", async () => {
    googleReturns({ email: "sam@lakeheadu.ca", hd: "gmail.com" });

    expect(await redirectedTo()).toBe("/login?error=google_domain");
  });

  test("maps a 403 from the account service to google_domain", async () => {
    googleReturns(goodClaims);
    fetch.mockResolvedValue(textResponse("Forbidden", 403));

    expect(await redirectedTo()).toBe("/login?error=google_domain");
  });

  test("maps other account service errors to google_failed", async () => {
    googleReturns(goodClaims);
    fetch.mockResolvedValue(textResponse("Boom", 500));

    expect(await redirectedTo()).toBe("/login?error=google_failed");
  });

  test("sends a new user to the profile and sets the cookie", async () => {
    googleReturns(goodClaims);
    fetch.mockResolvedValue(jsonResponse({ id: "1", token: "jwt-1", created: true }, 201));

    expect(await redirectedTo()).toBe("/profile");
    expect(fetch.mock.calls[0][0]).toBe(`${ACCOUNT_SERVICE}/api/v1/account/auth/google`);
    expect(cookieStore.set).toHaveBeenCalledWith("authToken", "jwt-1", expect.any(Object));
  });

  test("sends an existing user home", async () => {
    googleReturns(goodClaims);
    fetch.mockResolvedValue(jsonResponse({ id: "1", token: "jwt-1", created: false }));

    expect(await redirectedTo()).toBe("/");
  });

  test("maps a cancelled consent screen to google_cancelled", async () => {
    const err = new client.AuthorizationResponseError("denied");
    err.error = "access_denied";
    client.authorizationCodeGrant.mockRejectedValue(err);

    expect(await redirectedTo()).toBe("/login?error=google_cancelled");
  });
});
