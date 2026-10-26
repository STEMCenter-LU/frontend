import zlib from "node:zlib";
import { expect, test } from "@playwright/test";
import { createAccount, signIn } from "./helpers";

// a small solid-colour PNG, so tests can attach real photos
function png(name, [r, g, b]) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([length, body, sum]);
  };
  const size = 64;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: size }, () => [r, g, b]).flat())]);
  const pixels = zlib.deflateSync(Buffer.concat(Array.from({ length: size }, () => row)));
  const buffer = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", pixels), chunk("IEND", Buffer.alloc(0))]);
  return { name, mimeType: "image/png", buffer };
}

async function createListing(page, { title, price = "45.50", description, photos = [] }) {
  await page.goto("/my-listings");
  await page.getByRole("button", { name: /Create listing/ }).click();
  const dialog = page.getByRole("dialog", { name: "Create listing" });
  if (photos.length) {
    await dialog.locator('input[type="file"]').setInputFiles(photos);
    await expect(dialog.getByRole("button", { name: /^Remove photo/ })).toHaveCount(photos.length);
  }
  await dialog.getByLabel("Title").fill(title);
  await dialog.getByLabel("Category").selectOption("textbook");
  await dialog.getByLabel("Condition").selectOption("good");
  await dialog.getByLabel("Price (CAD)").fill(price);
  if (description) await dialog.getByLabel("Description").fill(description);
  await dialog.getByRole("button", { name: "Publish listing" }).click();
  await expect(dialog).toBeHidden();
}

async function newMember(browser) {
  const page = await browser.newPage();
  const account = await createAccount(page);
  await signIn(page, account);
  await expect(page).toHaveURL("/");
  return { page, account };
}

// a photo that actually loaded (the route answered with an image the browser could decode); waits for lazy ones
async function loaded(img) {
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
  return true;
}

test("a seller manages their listing from My Listings: edit, pending, sold, delete", async ({ page }) => {
  await signIn(page, await createAccount(page));
  await expect(page).toHaveURL("/");
  const title = `Linear Algebra ${Date.now()}`;
  await createListing(page, { title });

  await expect(page.getByRole("region", { name: "Current" }).getByRole("button", { name: title, exact: true })).toBeVisible();

  // one click on the card: the manage modal, edit form already open, no page change
  // the card itself, not the Create card's "is listed" note that also names it
  const card = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: title, exact: true }) });
  await card.getByRole("button", { name: title }).click();
  await expect(page).toHaveURL("/my-listings");
  const modal = page.getByRole("dialog", { name: "Manage listing" });
  await expect(modal.getByRole("button", { name: "Available" })).toHaveAttribute("aria-pressed", "true");
  await expect(modal.getByLabel("Title")).toHaveValue(title);
  await expect(modal.getByLabel("Price (CAD)")).toHaveValue("45.50");

  await modal.getByLabel("Price (CAD)").fill("30");
  await modal.getByLabel("Description").fill("Some highlighting in chapter 3.");
  await modal.getByRole("button", { name: "Save changes" }).click();
  await expect(modal.getByText("Changes saved.")).toBeVisible();
  await expect(card).toContainText("$30.00");

  // pending transaction, and the card behind follows
  await modal.getByRole("button", { name: "Pending", exact: true }).click();
  await expect(modal.getByRole("button", { name: "Pending", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(card).toContainText("Pending transaction");

  // closed and reopened: a fresh form with the saved values
  await modal.getByRole("button", { name: "Close" }).click();
  await expect(modal).toBeHidden();
  await card.getByRole("button", { name: title }).click();
  await expect(modal.getByLabel("Price (CAD)")).toHaveValue("30.00");
  await expect(modal.getByLabel("Description")).toHaveValue("Some highlighting in chapter 3.");

  // sold is final: asks first, then the listing locks
  await modal.getByRole("button", { name: "Sold", exact: true }).click();
  await page.getByRole("dialog", { name: "Mark this listing as sold?" }).getByRole("button", { name: "Mark as sold" }).click();
  await expect(modal).toContainText("This listing is sold");
  await expect(modal.getByLabel("Title")).toHaveCount(0);
  // and moves from Current down to Sold
  await expect(page.getByRole("region", { name: "Sold" }).getByRole("button", { name: title, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Current" }).getByRole("button", { name: title, exact: true })).toHaveCount(0);

  // delete still works: the modal closes and the card is gone
  await modal.getByRole("button", { name: "Delete listing" }).click();
  await page.getByRole("dialog", { name: "Delete this listing?" }).getByRole("button", { name: "Delete listing" }).click();
  await expect(modal).toBeHidden();
  await expect(page).toHaveURL("/my-listings");
  await expect(card).toHaveCount(0);
});

test("the marketplace shows other students' listings; one opens over it with photos, details and the seller's email", async ({ browser }) => {
  const seller = await newMember(browser);
  const title = `Physics lab kit ${Date.now()}`;
  await createListing(seller.page, {
    title,
    description: "Goggles, lab coat (M) and the 2nd-year manual.",
    photos: [png("front.png", [200, 30, 30]), png("back.png", [30, 30, 200])],
  });

  const buyer = await newMember(browser);
  const ownTitle = `Buyer's own ${Date.now()}`;
  await createListing(buyer.page, { title: ownTitle });

  const page = buyer.page;
  await page.goto("/listings");
  // their own listing isn't in the marketplace, the seller's is, with its cover photo
  await expect(page.getByRole("link", { name: ownTitle })).toHaveCount(0);
  const card = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: title }) });
  expect(await loaded(card.locator("img"))).toBe(true);

  await card.getByRole("link", { name: title }).click();
  await expect(page).toHaveURL(/\/listings\/[a-f0-9]{24}$/);
  const url = page.url();
  const popup = page.getByRole("dialog", { name: title });
  await expect(popup.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(popup).toContainText("$45.50");
  await expect(popup).toContainText("Listed just now");
  await expect(popup).toContainText("Goggles, lab coat (M) and the 2nd-year manual.");
  await expect(popup.getByRole("definition").filter({ hasText: "Good" })).toBeVisible();
  await expect(popup.getByRole("definition").filter({ hasText: "Textbook" })).toBeVisible();
  await expect(popup).toContainText("Ada Lovelace");
  await expect(popup.getByRole("link", { name: seller.account.email })).toHaveAttribute("href", new RegExp(`^mailto:${seller.account.email}\\?subject=`));
  await expect(popup.getByRole("link", { name: "Message seller" })).toHaveAttribute("href", /^mailto:/);
  // no seller tools on someone else's listing
  await expect(popup.getByRole("region", { name: "Manage your listing" })).toHaveCount(0);

  // the gallery: both photos, arrows to move between them
  const gallery = popup.getByRole("group", { name: `Photos of ${title}` });
  await expect(gallery).toContainText("1 / 2");
  expect(await loaded(gallery.getByRole("img", { name: `${title}, photo 1 of 2` }))).toBe(true);
  await gallery.getByRole("button", { name: "Next photo" }).click();
  await expect(gallery).toContainText("2 / 2");
  expect(await loaded(gallery.getByRole("img", { name: `${title}, photo 2 of 2` }))).toBe(true);

  // Escape closes it, back to the marketplace; Back does too
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/listings");
  await expect(popup).toBeHidden();
  await card.getByRole("link", { name: title }).click();
  await expect(popup).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/listings");
  await expect(popup).toBeHidden();

  // the listing's link opened directly: the full page, same listing
  await page.goto(url);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // a shared link opened signed out: sign in first, then straight to the listing
  const stranger = await browser.newPage();
  await stranger.goto(url);
  await expect(stranger).toHaveURL(/\/sign-in\?next=/);
  // the return path streams into the form with the request data; a person takes longer than this to type
  await expect(stranger.locator('form input[name="next"]').first()).toHaveValue(new URL(url).pathname);
  await stranger.getByLabel("School email", { exact: true }).fill(buyer.account.email);
  await stranger.getByLabel("Password", { exact: true }).fill(buyer.account.password);
  await stranger.getByRole("button", { name: "Sign in" }).click();
  await expect(stranger).toHaveURL(url);
  await expect(stranger.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // and the seller sees their own listing's page with their tools, not "Message seller"
  await seller.page.goto(url);
  await expect(seller.page.getByRole("region", { name: "Manage your listing" })).toBeVisible();
  await expect(seller.page.getByRole("link", { name: "Message seller" })).toHaveCount(0);
});

test("a seller adds and removes photos when editing from My Listings", async ({ page }) => {
  await signIn(page, await createAccount(page));
  await expect(page).toHaveURL("/");
  const title = `Calculator ${Date.now()}`;
  await createListing(page, { title, photos: [png("one.png", [0, 160, 0])] });

  const card = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: title, exact: true }) });
  expect(await loaded(card.locator("img"))).toBe(true);

  await card.getByRole("button", { name: title }).click();
  const modal = page.getByRole("dialog", { name: "Manage listing" });
  await expect(modal.getByRole("button", { name: /^Remove photo/ })).toHaveCount(1);
  await modal.locator('input[type="file"]').setInputFiles([png("two.png", [250, 200, 0]), png("three.png", [0, 0, 0])]);
  await expect(modal.getByRole("button", { name: /^Remove photo/ })).toHaveCount(3);
  await modal.getByRole("button", { name: "Remove photo 1" }).click();
  await modal.getByRole("button", { name: "Save changes" }).click();
  await expect(modal.getByText("Changes saved.")).toBeVisible();

  await modal.getByRole("button", { name: "Close" }).click();
  await card.getByRole("button", { name: title }).click();
  await expect(modal.getByRole("button", { name: /^Remove photo/ })).toHaveCount(2);
  expect(await loaded(modal.getByRole("img", { name: "Photo 1" }))).toBe(true);
});
