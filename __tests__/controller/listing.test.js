import { beforeEach, describe, expect, test, vi } from "vitest";
import { refresh } from "next/cache";
import { checkListing, createListing, editListing, getListing, getListingImage, getListings, getMyListings, readPhotos, removeListing, setListingStatus } from "@/controller/listing";
import { requireUser } from "@/controller/session";
import { Listing } from "@/model/listing";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

vi.mock("@/controller/session", () => ({ requireUser: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
// the real redirect() and notFound() throw to stop rendering, same here
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to) => {
    throw new Error(`REDIRECT ${to}`);
  }),
  notFound: vi.fn(() => {
    throw new Error("NOT FOUND");
  }),
}));
vi.mock("@/model/listing", () => ({
  Listing: {
    findAll: vi.fn(),
    findBySeller: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    uploadImage: vi.fn(),
    image: vi.fn(),
  },
}));
vi.mock("@/model/session", () => ({ Session: { getToken: vi.fn() } }));

const textbook = {
  _id: "l1",
  seller: "u1",
  title: "Calculus: Early Transcendentals",
  priceCents: 4550,
  category: "textbook",
  condition: "like-new",
  status: "active",
  school: "lakehead",
};

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue({ id: "u1" });
  Session.getToken.mockResolvedValue("jwt");
});

describe("getListings", () => {
  // someone else's, the marketplace is other students' listings
  const theirs = { ...textbook, seller: { _id: "u2", firstName: "Grace" } };

  test("gives views prices, labels and the cover photo, ready to show", async () => {
    Listing.findAll.mockResolvedValue({
      listings: [
        { ...theirs, images: [{ url: "/api/v1/listings/images/6ade6ca08124134811d3d8b2", alt: "cover" }, { url: "https://example.com/2.jpg" }] },
        { ...theirs, _id: "l2", priceCents: 0, category: "lab-equipment" },
      ],
    });

    expect(await getListings()).toEqual([
      {
        id: "l1",
        image: { src: "/listing-images/6ade6ca08124134811d3d8b2", alt: "cover" },
        title: "Calculus: Early Transcendentals",
        price: "$45.50",
        category: "Textbook",
        condition: "Like new",
        status: "active",
        statusLabel: "Available",
      },
      { id: "l2", image: null, title: "Calculus: Early Transcendentals", price: "Free", category: "Lab equipment", condition: "Like new", status: "active", statusLabel: "Available" },
    ]);
    expect(Listing.findAll).toHaveBeenCalledWith("jwt");
  });

  test("leaves out the member's own listings", async () => {
    Listing.findAll.mockResolvedValue({ listings: [theirs, { ...textbook, _id: "mine", seller: { _id: "u1" } }, { ...textbook, _id: "mine2", seller: "u1" }] });
    expect((await getListings()).map((listing) => listing.id)).toEqual(["l1"]);
  });

  test("accepts a bare array from the backend", async () => {
    Listing.findAll.mockResolvedValue([theirs]);
    expect(await getListings()).toHaveLength(1);
  });

  test("is null while the backend has no listing route", async () => {
    Listing.findAll.mockRejectedValue(new ApiError("Not Found", 404));
    expect(await getListings()).toBeNull();
  });

  test("lets other backend failures through", async () => {
    Listing.findAll.mockRejectedValue(new ApiError("Something went wrong", 500));
    await expect(getListings()).rejects.toThrow("Something went wrong");
  });

  test("needs a signed-in member", async () => {
    requireUser.mockRejectedValue(new Error("REDIRECT /sign-in"));
    await expect(getListings()).rejects.toThrow("REDIRECT /sign-in");
    expect(Listing.findAll).not.toHaveBeenCalled();
  });
});

describe("getMyListings", () => {
  test("asks for the signed-in member's listings, splits off the sold ones, and leaves out deleted ones", async () => {
    Listing.findBySeller.mockResolvedValue({
      listings: [
        textbook,
        { ...textbook, _id: "l2", status: "sold" },
        { ...textbook, _id: "l3", status: "deleted" },
        { ...textbook, _id: "l4", status: "reserved" },
        { ...textbook, _id: "l5", status: "removed" },
      ],
    });

    const mine = await getMyListings();
    expect(mine.current.map((listing) => [listing.id, listing.status])).toEqual([
      ["l1", "active"],
      ["l4", "reserved"],
      ["l5", "removed"],
    ]);
    expect(mine.sold.map((listing) => listing.id)).toEqual(["l2"]);
    expect(mine).toMatchObject({ page: 1, pageCount: 1 });
    expect(Listing.findBySeller).toHaveBeenCalledWith("u1", "jwt");
  });

  test("is null while the backend has no listing route", async () => {
    Listing.findBySeller.mockRejectedValue(new ApiError("Not Found", 404));
    expect(await getMyListings()).toBeNull();
  });

  test("puts the most recently created or edited first", async () => {
    Listing.findBySeller.mockResolvedValue({
      listings: [
        { ...textbook, _id: "old", createdAt: "2026-09-01T00:00:00Z", updatedAt: "2026-09-01T00:00:00Z" },
        { ...textbook, _id: "edited", createdAt: "2026-08-01T00:00:00Z", updatedAt: "2026-10-20T00:00:00Z" },
        { ...textbook, _id: "new", createdAt: "2026-10-10T00:00:00Z", updatedAt: "2026-10-10T00:00:00Z" },
        { ...textbook, _id: "undated" },
      ],
    });

    expect((await getMyListings()).current.map((listing) => listing.id)).toEqual(["edited", "new", "old", "undated"]);
  });

  describe("pages current listings 11 at a time (12 spaces with the Create card), sold ones all at once", () => {
    const many = (n, status = "active") => Array.from({ length: n }, (_, i) => ({ ...textbook, _id: `${status}${i}`, status }));

    test.each([
      [undefined, 1, 11],
      ["2", 2, 11],
      ["3", 3, 3],
      ["9", 3, 3], // past the end => the last page
      ["0", 1, 11],
      ["two", 1, 11],
    ])("?page=%s => page %i with %i listings", async (page, expected, count) => {
      Listing.findBySeller.mockResolvedValue({ listings: [...many(25), ...many(14, "sold")] });

      const mine = await getMyListings(page);
      expect(mine).toMatchObject({ page: expected, pageCount: 3 });
      expect(mine.current).toHaveLength(count);
      expect(mine.sold).toHaveLength(14);
    });

    test("one page when nothing is current", async () => {
      Listing.findBySeller.mockResolvedValue({ listings: many(2, "sold") });
      expect(await getMyListings("4")).toMatchObject({ current: [], page: 1, pageCount: 1 });
    });
  });
});

const form = (fields) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

const valid = { title: "  Calculus 9th ed.  ", category: "textbook", condition: "like-new", price: "$45.5", isbn: "978-0-306-40615-7", description: "" };

describe("checkListing", () => {
  test("builds the backend body: cents, digits-only ISBN, no empty description", () => {
    const { errors, listing } = checkListing({ ...valid, title: valid.title.trim() });
    expect(errors).toEqual({});
    expect(listing).toEqual({ title: "Calculus 9th ed.", category: "textbook", condition: "like-new", priceCents: 4550, isbn: "9780306406157" });
  });

  test("0 is free, and an ISBN-10 ending in X passes", () => {
    const { errors, listing } = checkListing({ ...valid, price: "0", isbn: "0-8044-2957-X" });
    expect(errors).toEqual({});
    expect(listing).toMatchObject({ priceCents: 0, isbn: "080442957X" });
  });

  test.each([
    ["title", { title: "ab" }],
    ["title", { title: "x".repeat(101) }],
    ["description", { description: "x".repeat(2001) }],
    ["category", { category: "car" }],
    ["condition", { condition: "" }],
    ["price", { price: "" }],
    ["price", { price: "free" }],
    ["price", { price: "4.999" }],
    ["price", { price: "-5" }],
    ["price", { price: "10000.01" }],
    ["isbn", { isbn: "9780306406158" }],
    ["isbn", { isbn: "12345" }],
  ])("flags %s for %j", (field, change) => {
    expect(Object.keys(checkListing({ ...valid, ...change }).errors)).toEqual([field]);
  });
});

describe("createListing", () => {
  test("sends the checked listing, then refreshes the page", async () => {
    Listing.create.mockResolvedValue({ listing: { _id: "l9" } });

    const state = await createListing(null, form(valid));

    expect(state.status).toBe("created");
    expect(Listing.create).toHaveBeenCalledWith(expect.objectContaining({ title: "Calculus 9th ed.", priceCents: 4550 }), "jwt");
    expect(refresh).toHaveBeenCalled();
  });

  test("returns every field error without calling the backend", async () => {
    const state = await createListing(null, form({ title: "", price: "abc" }));

    expect(state.status).toBe("error");
    expect(Object.keys(state.errors)).toEqual(["title", "category", "condition", "price"]);
    expect(state.values.price).toBe("abc");
    expect(Listing.create).not.toHaveBeenCalled();
  });

  test("says listings aren't available while the backend has no listing route", async () => {
    Listing.create.mockRejectedValue(new ApiError("Not Found", 404));
    const state = await createListing(null, form(valid));
    expect(state).toMatchObject({ status: "error", message: "Listings aren't available yet. Check back soon." });
    expect(refresh).not.toHaveBeenCalled();
  });

  test("passes the backend's field errors through", async () => {
    Listing.create.mockRejectedValue(new ApiError("Invalid listing", 400, { errors: { title: "Too short" } }));
    const state = await createListing(null, form(valid));
    expect(state).toMatchObject({ status: "error", message: "Invalid listing", errors: { title: "Too short" } });
  });
});

describe("getListing", () => {
  const detail = { ...textbook, isbn: "9780306406157", description: "Barely used", createdAt: "2026-10-01T12:00:00Z" };

  test("gives its seller the edit form's values, and says it can still change", async () => {
    Listing.findById.mockResolvedValue({ listing: { ...detail, seller: { _id: "u1", firstName: "Ada", lastName: "Lovelace" } } });

    expect(await getListing("l1")).toMatchObject({
      id: "l1",
      price: "$45.50",
      statusLabel: "Available",
      isMine: true,
      editable: true,
      form: { title: detail.title, price: "45.50", category: "textbook", condition: "like-new", isbn: "9780306406157", description: "Barely used" },
    });
    expect(Listing.findById).toHaveBeenCalledWith("l1", "jwt");
  });

  test("shows someone else's listing: photos, when it was listed, and who by with a link to email them", async () => {
    Listing.findById.mockResolvedValue({
      listing: {
        ...detail,
        images: [{ url: "/api/v1/listings/images/6ade6ca08124134811d3d8b2" }, { url: "https://example.com/2.jpg", alt: "back" }],
        seller: {
          _id: "u2",
          firstName: "Grace",
          lastName: "Hopper",
          program: "computer-science-hbsc",
          rating: { average: 4.567, count: 3 },
          email: "grace@lakeheadu.ca",
        },
      },
    });

    const listing = await getListing("l1", new Date("2026-10-04T12:00:00Z"));
    expect(listing).toMatchObject({
      isMine: false,
      editable: false,
      form: null,
      images: [
        { src: "/listing-images/6ade6ca08124134811d3d8b2", alt: "" },
        { src: "https://example.com/2.jpg", alt: "back" },
      ],
      listedAgo: "3 days ago",
      seller: {
        name: "Grace Hopper",
        initials: "GH",
        program: "Computer Science (HBSc)",
        rating: { average: 4.6, count: 3 },
        email: "grace@lakeheadu.ca",
      },
    });
    const mail = new URL(listing.seller.message);
    expect(mail.protocol).toBe("mailto:");
    expect(mail.pathname).toBe("grace@lakeheadu.ca");
    expect(mail.searchParams.get("subject")).toBe("About your STEM Center listing: Calculus: Early Transcendentals");
    expect(mail.searchParams.get("body")).toBe('Hi Grace, is "Calculus: Early Transcendentals" still available?');
    // spaces as %20, which every mail app reads (some show a + literally)
    expect(listing.seller.message).not.toContain("+");
  });

  test.each([
    ["2026-10-01T12:00:30Z", "just now"],
    ["2026-10-01T12:05:00Z", "5 minutes ago"],
    ["2026-10-01T15:00:00Z", "3 hours ago"],
    ["2026-10-02T13:00:00Z", "yesterday"],
    ["2026-10-20T12:00:00Z", "2 weeks ago"],
    ["2027-01-15T12:00:00Z", "3 months ago"],
  ])("listed at noon on Oct 1, seen at %s => %s", async (now, ago) => {
    Listing.findById.mockResolvedValue({ listing: { ...detail, seller: { _id: "u2" } } });
    expect((await getListing("l1", new Date(now))).listedAgo).toBe(ago);
  });

  test("no ratings and no email => nothing to show for them", async () => {
    Listing.findById.mockResolvedValue({ listing: { ...detail, seller: { _id: "u2", firstName: "Grace" } } });
    expect((await getListing("l1")).seller).toMatchObject({ rating: null, email: null, message: null, program: null });
  });

  test("a shared link opened signed out comes back to the listing after signing in", async () => {
    Listing.findById.mockResolvedValue({ listing: { ...detail, seller: { _id: "u2" } } });
    await getListing("abc 1");
    expect(requireUser).toHaveBeenCalledWith("/listings/abc%201");
  });

  test.each(["sold", "removed"])("a %s listing can't be edited any more", async (status) => {
    Listing.findById.mockResolvedValue({ listing: { ...detail, status, seller: { _id: "u1" } } });
    expect(await getListing("l1")).toMatchObject({ isMine: true, editable: false });
  });

  test("renders the 404 page when the listing isn't there", async () => {
    Listing.findById.mockRejectedValue(new ApiError("Not Found", 404));
    await expect(getListing("nope")).rejects.toThrow("NOT FOUND");
  });
});

describe("editListing", () => {
  test("sends the checked listing, clearing fields the member emptied, then refreshes", async () => {
    Listing.update.mockResolvedValue({ listing: { _id: "l1" } });

    const state = await editListing(null, form({ ...valid, id: "l1", isbn: "" }));

    expect(state.status).toBe("saved");
    expect(Listing.update).toHaveBeenCalledWith(
      "l1",
      { title: "Calculus 9th ed.", category: "textbook", condition: "like-new", priceCents: 4550, description: "", isbn: "", images: [] },
      "jwt",
    );
    expect(refresh).toHaveBeenCalled();
  });

  test("keeps the photos left in the form, in order, then uploads the new ones after them", async () => {
    Listing.update.mockResolvedValue({ listing: { _id: "l1" } });
    Listing.uploadImage.mockResolvedValue({ image: { url: "/api/v1/listings/images/bbbbbbbbbbbbbbbbbbbbbbbb" } });
    const data = form({ ...valid, id: "l1" });
    data.append("keepImages", "/api/v1/listings/images/aaaaaaaaaaaaaaaaaaaaaaaa");
    data.append("keepImages", "https://example.com/1.jpg");
    data.append("photos", new File(["x"], "new.jpg", { type: "image/jpeg" }));

    expect((await editListing(null, data)).status).toBe("saved");
    expect(Listing.uploadImage).toHaveBeenCalledWith(expect.any(File), "jwt");
    expect(Listing.update.mock.calls[0][1].images).toEqual([
      { url: "/api/v1/listings/images/aaaaaaaaaaaaaaaaaaaaaaaa" },
      { url: "https://example.com/1.jpg" },
      { url: "/api/v1/listings/images/bbbbbbbbbbbbbbbbbbbbbbbb" },
    ]);
  });

  test("returns field errors without calling the backend", async () => {
    const state = await editListing(null, form({ ...valid, id: "l1", price: "lots" }));
    expect(state).toMatchObject({ status: "error", errors: { price: expect.any(String) } });
    expect(Listing.update).not.toHaveBeenCalled();
  });

  test("passes on the backend's refusal once sold", async () => {
    Listing.update.mockRejectedValue(new ApiError("This listing is sold, it can't be edited.", 409));
    const state = await editListing(null, form({ ...valid, id: "l1" }));
    expect(state).toMatchObject({ status: "error", message: "This listing is sold, it can't be edited." });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("setListingStatus", () => {
  test.each([
    ["reserved", "Marked as pending transaction."],
    ["active", "Marked as available."],
    ["sold", "Marked as sold."],
  ])("sends only the new status %s", async (status, message) => {
    Listing.update.mockResolvedValue({ listing: { _id: "l1", status } });

    expect(await setListingStatus(null, form({ id: "l1", status }))).toEqual({ status: "saved", message });
    expect(Listing.update).toHaveBeenCalledWith("l1", { status }, "jwt");
    expect(refresh).toHaveBeenCalled();
  });

  test.each(["deleted", "removed", ""])("won't send %j, which a seller can't set", async (status) => {
    expect((await setListingStatus(null, form({ id: "l1", status }))).status).toBe("error");
    expect(Listing.update).not.toHaveBeenCalled();
  });

  test("passes on the backend's refusal for someone else's listing", async () => {
    Listing.update.mockRejectedValue(new ApiError("Only the seller can change this listing.", 403));
    expect(await setListingStatus(null, form({ id: "l1", status: "reserved" }))).toMatchObject({
      status: "error",
      message: "Only the seller can change this listing.",
    });
  });
});

describe("removeListing", () => {
  test("deletes it, then goes back to My Listings", async () => {
    Listing.remove.mockResolvedValue({ success: true });

    await expect(removeListing(null, form({ id: "l1" }))).rejects.toThrow("REDIRECT /my-listings");
    expect(Listing.remove).toHaveBeenCalledWith("l1", "jwt");
  });

  test("stays on the page with a message when the listing is already gone", async () => {
    Listing.remove.mockRejectedValue(new ApiError("Not Found", 404));
    expect(await removeListing(null, form({ id: "l1" }))).toMatchObject({ status: "error", message: "This listing no longer exists." });
  });
});

describe("photos", () => {
  const photo = (name = "a.jpg", type = "image/jpeg", size = 10) => new File(["x".repeat(size)], name, { type });

  test("createListing uploads each photo, then lists them in order", async () => {
    Listing.uploadImage
      .mockResolvedValueOnce({ image: { url: "/api/v1/listings/images/111111111111111111111111" } })
      .mockResolvedValueOnce({ image: { url: "/api/v1/listings/images/222222222222222222222222" } });
    Listing.create.mockResolvedValue({ listing: { _id: "l9" } });
    const data = form(valid);
    data.append("photos", photo("1.jpg"));
    data.append("photos", photo("2.png", "image/png"));

    expect((await createListing(null, data)).status).toBe("created");
    expect(Listing.create.mock.calls[0][0].images).toEqual([
      { url: "/api/v1/listings/images/111111111111111111111111" },
      { url: "/api/v1/listings/images/222222222222222222222222" },
    ]);
  });

  test("createListing without photos sends no images", async () => {
    Listing.create.mockResolvedValue({ listing: { _id: "l9" } });
    await createListing(null, form(valid));
    expect(Listing.create.mock.calls[0][0]).not.toHaveProperty("images");
    expect(Listing.uploadImage).not.toHaveBeenCalled();
  });

  test("a photo the backend refuses stops the listing, with its message", async () => {
    Listing.uploadImage.mockRejectedValue(new ApiError("Use a JPEG, PNG, WebP or GIF photo.", 415));
    const data = form(valid);
    data.append("photos", photo());

    expect(await createListing(null, data)).toMatchObject({ status: "error", message: "Use a JPEG, PNG, WebP or GIF photo." });
    expect(Listing.create).not.toHaveBeenCalled();
  });

  test.each([
    ["more than 8", () => Array.from({ length: 9 }, () => photo()), "Add up to 8 photos."],
    ["not an image", () => [photo("notes.pdf", "application/pdf")], "Photos need to be images (JPEG, PNG, WebP or GIF)."],
    ["over 5 MB", () => [photo("big.jpg", "image/jpeg", 5 * 1024 * 1024 + 1)], "Each photo can be up to 5 MB."],
  ])("readPhotos refuses %s", (_, files, message) => {
    const data = new FormData();
    for (const file of files()) data.append("photos", file);
    expect(readPhotos(data)).toEqual({ error: message });
  });

  test("readPhotos counts kept photos toward the 8, and skips an empty file input", () => {
    const data = new FormData();
    for (let i = 0; i < 7; i++) data.append("keepImages", `/api/v1/listings/images/${String(i).repeat(24)}`);
    data.append("photos", new File([], ""));
    data.append("photos", photo());
    expect(readPhotos(data)).toMatchObject({ files: [expect.any(File)] });
    data.append("photos", photo());
    expect(readPhotos(data)).toEqual({ error: "Add up to 8 photos." });
  });

  test("getListingImage passes the photo through with the member's session", async () => {
    Listing.image.mockResolvedValue(new Response("png-bytes", { headers: { "Content-Type": "image/png" } }));
    const res = await getListingImage("6ade6ca08124134811d3d8b2");
    expect(Listing.image).toHaveBeenCalledWith("6ade6ca08124134811d3d8b2", "jwt");
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Cache-Control")).toContain("private");
    expect(await res.text()).toBe("png-bytes");
  });

  test("getListingImage answers 401 signed out and the backend's status when it's not there", async () => {
    Session.getToken.mockResolvedValueOnce(null);
    expect((await getListingImage("x")).status).toBe(401);
    Listing.image.mockRejectedValue(new ApiError("Photo not found.", 404));
    expect((await getListingImage("x")).status).toBe(404);
  });
});
