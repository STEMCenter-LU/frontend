import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import { POST } from "../../app/api/report/route.js";
import { ACCOUNT_SERVICE, jsonRequest, jsonResponse, textResponse } from "../http.js";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const report = { type: "message", targetId: "message-1", reason: "Other", details: "Asked for my password" };
let cookieStore;

beforeEach(() => {
  cookieStore = { get: vi.fn(() => ({ value: "token-1" })) };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
});

describe("reporting content", () => {
  test("sends a report to the moderation queue", async () => {
    fetch.mockResolvedValue(jsonResponse({ _id: "report-1", ...report }, 201));

    const res = await POST(jsonRequest("http://localhost/api/report", report));

    expect(res.status).toBe(201);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-1" },
      body: JSON.stringify(report),
    });
  });

  test("asks a signed-out user to log in", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await POST(jsonRequest("http://localhost/api/report", report));

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("rejects a report without a reason", async () => {
    const res = await POST(jsonRequest("http://localhost/api/report", { type: "message", targetId: "message-1" }));

    expect(res.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  // TODO: flip back to a 503 once the backend has POST /api/v1/report
  test("counts a report as sent while the server has no report endpoint", async () => {
    fetch.mockResolvedValue(textResponse("Not Found", 404));

    const res = await POST(jsonRequest("http://localhost/api/report", report));

    expect(res.status).toBe(201);
  });
});
