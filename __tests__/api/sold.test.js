import { beforeEach, describe, expect, test, vi } from "vitest";
import { cookies } from "next/headers";
import { PUT } from "../../app/api/listings/[id]/sold/route.js";
import { LISTING_SERVICE, jsonRequest, jsonResponse, routeParams } from "../http.js";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

let cookieStore;

beforeEach(() => {
  cookieStore = { get: vi.fn(() => ({ value: "token-1" })) };
  cookies.mockResolvedValue(cookieStore);
  vi.stubGlobal("fetch", vi.fn());
});

describe("marking a listing as sold", () => {
  test("sends the buyer to the listing service", async () => {
    fetch.mockResolvedValue(jsonResponse({ _id: "listing-1", status: "sold", buyer: "user-2" }));

    const res = await PUT(jsonRequest("http://localhost/api/listings/listing-1/sold", { buyer: "user-2" }, "PUT"), routeParams("listing-1"));

    expect(res.status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(`${LISTING_SERVICE}/api/v1/listing/listing-1/sold`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-1" },
      body: JSON.stringify({ buyer: "user-2" }),
    });
  });

  test("needs a buyer", async () => {
    const res = await PUT(jsonRequest("http://localhost/api/listings/listing-1/sold", {}, "PUT"), routeParams("listing-1"));

    expect(res.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("passes on the service saying no", async () => {
    fetch.mockResolvedValue(jsonResponse({ error: "The buyer has to have messaged you about this listing" }, 400));

    const res = await PUT(jsonRequest("http://localhost/api/listings/listing-1/sold", { buyer: "user-3" }, "PUT"), routeParams("listing-1"));

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("The buyer has to have messaged you about this listing");
  });
});
