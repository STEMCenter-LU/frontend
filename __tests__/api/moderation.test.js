import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { isModerator } from "../../app/util/functions.js";
import { PATCH } from "../../app/api/report/[id]/route.js";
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

describe("moderation queue", () => {
  test("lets only moderators and admins see the queue", () => {
    const tokenWith = (roles) => jwt.sign({ id: "user-1", roles }, "test-secret");

    expect(isModerator(tokenWith(["moderator"]))).toBe(true);
    expect(isModerator(tokenWith(["student", "admin"]))).toBe(true);
    expect(isModerator(tokenWith(["student"]))).toBe(false);
    expect(isModerator(undefined)).toBe(false);
  });

  test("asks a signed-out user to log in", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await PATCH(jsonRequest("http://localhost/api/report/report-1", { action: "dismiss" }, "PATCH"), routeParams("report-1"));

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("passes on a 403 when a student tries to resolve a report", async () => {
    fetch.mockResolvedValue(jsonResponse({ error: "Forbidden" }, 403));

    const res = await PATCH(jsonRequest("http://localhost/api/report/report-1", { action: "remove" }, "PATCH"), routeParams("report-1"));

    expect(res.status).toBe(403);
  });

  test("sends the action when a report is resolved", async () => {
    fetch.mockResolvedValue(jsonResponse({ updated: 3 }));

    const res = await PATCH(jsonRequest("http://localhost/api/report/report-1", { action: "remove" }, "PATCH"), routeParams("report-1"));

    expect(res.status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/report/report-1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-1" },
      body: JSON.stringify({ action: "remove" }),
    });
  });

  test("rejects an action that isn't dismiss or remove", async () => {
    const res = await PATCH(jsonRequest("http://localhost/api/report/report-1", { action: "ban" }, "PATCH"), routeParams("report-1"));

    expect(res.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
});
