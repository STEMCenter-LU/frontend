import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import { GET } from "../../app/api/groupchat/unread/route.js";
import { POST } from "../../app/api/groupchat/[id]/read/route.js";
import { ACCOUNT_SERVICE, jsonResponse, routeParams, textResponse } from "../http.js";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

let cookieStore;

beforeEach(() => {
  cookieStore = { get: vi.fn(() => ({ value: "token-1" })) };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
});

describe("checking for unread messages", () => {
  test("returns the unread count for each chat", async () => {
    const unread = { total: 3, chats: [{ _id: "chat-1", title: "Calculus textbook - Sam", unreadCount: 3 }] };
    fetch.mockResolvedValue(jsonResponse(unread));

    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(unread);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/groupchat/unread`, {
      headers: { Authorization: "Bearer token-1" },
      cache: "no-store",
    });
  });

  test("asks a signed-out user to log in", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await GET();

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  // TODO: drop this once the backend has GET /api/v1/groupchat/unread
  test("counts nothing as unread while the server has no unread endpoint", async () => {
    fetch.mockResolvedValue(textResponse("Not Found", 404));

    const res = await GET();

    expect(await res.json()).toEqual({ total: 0, chats: [] });
  });
});

describe("marking a chat read", () => {
  test("tells the server the chat was read", async () => {
    fetch.mockResolvedValue(jsonResponse({ ok: true }));

    const res = await POST(new Request("http://localhost/api/groupchat/chat-1/read", { method: "POST" }), routeParams("chat-1"));

    expect(res.status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(`${ACCOUNT_SERVICE}/api/v1/groupchat/chat-1/read`, {
      method: "POST",
      headers: { Authorization: "Bearer token-1" },
    });
  });

  test("asks a signed-out user to log in", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await POST(new Request("http://localhost/api/groupchat/chat-1/read", { method: "POST" }), routeParams("chat-1"));

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
});
