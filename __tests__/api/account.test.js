import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import { GET, POST } from "../../app/api/account/route.js";
import { DELETE, GET as getById } from "../../app/api/account/[id]/route.js";
import { ACCOUNT_SERVICE, jsonRequest, jsonResponse, routeParams, textResponse } from "../http.js";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const user = {
  _id: "user-1",
  email: "ada@lakeheadu.ca",
  firstName: "Ada",
  lastName: "Lovelace",
};

let cookieStore;

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  cookieStore = { get: vi.fn(() => ({ value: "token-1" })), set: vi.fn() };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
});

describe("account", () => {
  test("reads the signed-in user", async () => {
    fetch.mockResolvedValue(jsonResponse(user));

    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(user);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/account`, {
      headers: { Authorization: "Bearer token-1" },
    });
  });

  test("reads one user by id", async () => {
    fetch.mockResolvedValue(jsonResponse(user));

    const res = await getById(new Request("http://localhost/api/account/user-1"), routeParams("user-1"));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(user);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/account/user-1`, {
      headers: { Authorization: "Bearer token-1" },
    });
  });

  test("updates the signed-in user's settings", async () => {
    const updated = { ...user, firstName: "Augusta" };
    fetch.mockResolvedValue(jsonResponse(updated));
    const body = { firstName: "Augusta" };

    const res = await POST(jsonRequest("http://localhost/api/account", body));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(updated);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/account`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-1",
      },
      body: JSON.stringify(body),
    });
  });

  test("deletes a user account", async () => {
    fetch.mockResolvedValue(new Response(null, { status: 204 }));

    const res = await DELETE(new Request("http://localhost/api/account/user-1", { method: "DELETE" }), routeParams("user-1"));

    expect(res.status).toBe(204);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/account/user-1`, {
      method: "DELETE",
      headers: { Authorization: "Bearer token-1" },
    });
  });

  test("refuses account reads without a session", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const current = await GET();
    const one = await getById(new Request("http://localhost/api/account/user-1"), routeParams("user-1"));

    expect(current.status).toBe(401);
    expect(one.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("refuses account changes without a session", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const update = await POST(jsonRequest("http://localhost/api/account", { firstName: "Nope" }));
    const remove = await DELETE(
      new Request("http://localhost/api/account/user-1", { method: "DELETE" }),
      routeParams("user-1"),
    );

    expect(update.status).toBe(401);
    expect(remove.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("forwards a failed account request", async () => {
    fetch.mockResolvedValue(textResponse("forbidden", 403));

    const res = await GET();

    expect(res.status).toBe(403);
    expect(await res.text()).toBe("forbidden");
  });
});
