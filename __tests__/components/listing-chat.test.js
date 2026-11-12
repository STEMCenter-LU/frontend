import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import Listing from "../../app/components/Listing.jsx";

const listing = {
  title: "Book",
  price: 5,
  createdAt: "2026-01-01T00:00:00.000Z",
  descriptionText: "A book",
  Owner: {
    _id: "seller-1",
    firstName: "Ada",
    lastName: "Lovelace",
    email: "ada@lakeheadu.ca",
  },
};

describe("message seller", () => {
  test("opens the seller's Google Chat", () => {
    const html = renderToStaticMarkup(createElement(Listing, { listing, isOwner: false }));

    expect(html).toContain("Message seller");
    expect(html).toContain('href="https://chat.google.com/u/0/dm/ada%40lakeheadu.ca"');
    expect(html).toContain('target="_blank"');
  });

  test("hides the button on the seller's own listing", () => {
    const html = renderToStaticMarkup(createElement(Listing, { listing, isOwner: true }));

    expect(html).not.toContain("Message seller");
  });
});
