import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { isAdmin } from "../../app/util/functions.js";
import { PATCH } from "../../app/api/account/[id]/role/route.js";
import { ACCOUNT_SERVICE, jsonRequest, jsonResponse, routeParams } from "../http.js";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

let cookieStore;

beforeEach(() => {
  cookieStore = { get: vi.fn(() => ({ value: "token-1" })) };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
});

describe("role management", () => {
  test("lets only admins see the users page", () => {
    const tokenWith = (roles) => jwt.sign({ id: "user-1", roles }, "test-secret");

    expect(isAdmin(tokenWith(["admin"]))).toBe(true);
    expect(isAdmin(tokenWith(["moderator"]))).toBe(false);
    expect(isAdmin(tokenWith(["student"]))).toBe(false);
    expect(isAdmin(undefined)).toBe(false);
  });

  test("asks a signed-out user to log in", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await PATCH(jsonRequest("http://localhost/api/account/user-2/role", { role: "moderator" }, "PATCH"), routeParams("user-2"));

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("rejects a role that doesn't exist", async () => {
    const res = await PATCH(jsonRequest("http://localhost/api/account/user-2/role", { role: "owner" }, "PATCH"), routeParams("user-2"));

    expect(res.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("passes on a 403 when a non-admin tries to change a role", async () => {
    fetch.mockResolvedValue(jsonResponse({ error: "Forbidden" }, 403));

    const res = await PATCH(jsonRequest("http://localhost/api/account/user-2/role", { role: "moderator" }, "PATCH"), routeParams("user-2"));

    expect(res.status).toBe(403);
  });

  test("sends the role when it is changed", async () => {
    fetch.mockResolvedValue(jsonResponse({ _id: "user-2", roles: ["moderator"] }));

    const res = await PATCH(jsonRequest("http://localhost/api/account/user-2/role", { role: "moderator" }, "PATCH"), routeParams("user-2"));

    expect(res.status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/account/user-2/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-1" },
      body: JSON.stringify({ role: "moderator" }),
    });
  });
});
