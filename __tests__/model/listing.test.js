import { beforeEach, expect, test, vi } from "vitest";
import { Listing } from "@/model/listing";
import { apiRequest } from "@/model/api";

vi.mock("@/model/api", () => ({ apiRequest: vi.fn().mockResolvedValue({}) }));

beforeEach(() => {
  vi.mocked(apiRequest).mockClear();
  vi.stubEnv("LISTING_API_URL", "http://listing.test");
});

test.each([
  ["findAll", ["jwt"], "/api/v1/listings", { token: "jwt" }],
  ["findBySeller", ["u 1", "jwt"], "/api/v1/listings?seller=u%201&limit=100", { token: "jwt" }],
  ["findById", ["l1", "jwt"], "/api/v1/listings/l1", { token: "jwt" }],
  ["create", [{ title: "Calc" }, "jwt"], "/api/v1/listings", { method: "POST", body: { title: "Calc" }, token: "jwt" }],
  ["update", ["l1", { priceCents: 1 }, "jwt"], "/api/v1/listings/l1", { method: "PUT", body: { priceCents: 1 }, token: "jwt" }],
  ["remove", ["l1", "jwt"], "/api/v1/listings/l1", { method: "DELETE", token: "jwt" }],
])("Listing.%s calls the listing service's matching endpoint", async (method, args, path, options) => {
  await Listing[method](...args);
  expect(apiRequest).toHaveBeenCalledWith(path, { ...options, baseUrl: "http://listing.test" });
});

test("falls back to API_URL when LISTING_API_URL isn't set", async () => {
  vi.stubEnv("LISTING_API_URL", "");
  await Listing.findAll("jwt");
  expect(apiRequest).toHaveBeenCalledWith("/api/v1/listings", expect.objectContaining({ baseUrl: "http://api.test" }));
});
