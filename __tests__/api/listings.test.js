import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import { GET, POST } from "../../app/api/listings/route.js";
import { jsonRequest, jsonResponse, LISTING_SERVICE, textResponse } from "../http.js";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const listing = {
  _id: "listing-1",
  title: "Calculus",
  descriptionText: "Lightly used",
  imageUrl: "https://example.com/calc.jpg",
  price: 25,
};

let cookieStore;

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  cookieStore = { get: vi.fn(), set: vi.fn() };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
});

describe("listings", () => {
  test("reads every listing from the listing service", async () => {
    fetch.mockResolvedValue(jsonResponse([listing]));

    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([listing]);
    expect(fetch).toHaveBeenCalledWith(`${LISTING_SERVICE}/api/v1/listing`);
  });

  test("forwards a failed list request", async () => {
    fetch.mockResolvedValue(textResponse("not found", 404));

    const res = await GET();

    expect(res.status).toBe(404);
    expect(await res.text()).toBe("not found");
  });

  test("reports when the listing service is down", async () => {
    fetch.mockRejectedValue(new Error("connect ECONNREFUSED"));

    const res = await GET();

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: "Listing service is unavailable. Is it running?",
    });
  });

  test("creates a listing for the signed-in user", async () => {
    cookieStore.get.mockReturnValue({ value: "token-1" });
    fetch.mockResolvedValue(jsonResponse({ message: "created" }, 201));
    const body = {
      title: listing.title,
      descriptionText: listing.descriptionText,
      imageUrl: listing.imageUrl,
      price: listing.price,
    };

    const res = await POST(jsonRequest("http://localhost/api/listings", body));

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ message: "created" });
    expect(fetch).toHaveBeenCalledWith(`${LISTING_SERVICE}/api/v1/listing`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-1",
      },
      body: JSON.stringify(body),
    });
  });

  test("refuses to create a listing without a session", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await POST(jsonRequest("http://localhost/api/listings", { title: "Calc" }));

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Unauthorized" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
