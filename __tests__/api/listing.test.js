import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import { DELETE, GET, PUT } from "../../app/api/listings/[id]/route.js";
import { jsonRequest, jsonResponse, LISTING_SERVICE, routeParams, textResponse } from "../http.js";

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
  cookieStore = { get: vi.fn(() => ({ value: "token-1" })), set: vi.fn() };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
});

describe("one listing", () => {
  test("reads a listing by id", async () => {
    fetch.mockResolvedValue(jsonResponse(listing));

    const res = await GET(new Request("http://localhost/api/listings/listing-1"), routeParams("listing-1"));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(listing);
    expect(fetch.mock.calls[0][0]).toBe(`${LISTING_SERVICE}/api/v1/listing/listing-1`);
  });

  test("updates a listing for the signed-in user", async () => {
    const updated = { ...listing, title: "Calculus, 9th ed.", price: 20 };
    fetch.mockResolvedValue(jsonResponse(updated));
    const body = { title: updated.title, price: updated.price };

    const res = await PUT(
      jsonRequest("http://localhost/api/listings/listing-1", body, "PUT"),
      routeParams("listing-1"),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(updated);
    expect(fetch).toHaveBeenCalledWith(`${LISTING_SERVICE}/api/v1/listing/listing-1`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-1",
      },
      body: JSON.stringify(body),
    });
  });

  test("deletes a listing for the signed-in user", async () => {
    fetch.mockResolvedValue(new Response(null, { status: 204 }));

    const res = await DELETE(new Request("http://localhost/api/listings/listing-1", { method: "DELETE" }), routeParams("listing-1"));

    expect(res.status).toBe(204);
    expect(fetch).toHaveBeenCalledWith(`${LISTING_SERVICE}/api/v1/listing/listing-1`, {
      method: "DELETE",
      headers: { Authorization: "Bearer token-1" },
    });
  });

  test("refuses an update without a session", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await PUT(
      jsonRequest("http://localhost/api/listings/listing-1", { title: "Nope" }, "PUT"),
      routeParams("listing-1"),
    );

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("refuses a delete without a session", async () => {
    cookieStore.get.mockReturnValue(undefined);

    const res = await DELETE(
      new Request("http://localhost/api/listings/listing-1", { method: "DELETE" }),
      routeParams("listing-1"),
    );

    expect(res.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("forwards a missing listing", async () => {
    fetch.mockResolvedValue(textResponse("missing", 404));

    const res = await GET(new Request("http://localhost/api/listings/missing"), routeParams("missing"));

    expect(res.status).toBe(404);
    expect(await res.text()).toBe("missing");
  });

  test("reports when the listing service is down", async () => {
    fetch.mockRejectedValue(new Error("connect ECONNREFUSED"));

    const res = await GET(new Request("http://localhost/api/listings/listing-1"), routeParams("listing-1"));

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: "Listing service is unavailable. Is it running?",
    });
  });
});
