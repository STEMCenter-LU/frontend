import { expect, test } from "@playwright/test";
import { confirmEmail, createAccount, emailLink, signIn, signUp, uniqueEmail, uniquePassword } from "./helpers";

test("a student signs up, confirms their email, signs in and out", async ({ page }) => {
  const user = { email: uniqueEmail(), password: uniquePassword() };

  await signUp(page, { ...user, firstName: "Grace", lastName: "Hopper", program: "Computer Science (HBSc)", startStudyYear: "2024", endStudyYear: "2028" });
  await expect(page.getByText("Check your school inbox")).toBeVisible();
  await expect(page.getByText(user.email)).toBeVisible();

  await confirmEmail(page, user.email);
  await page.getByRole("link", { name: "Sign in" }).click();
  await signIn(page, user);

  await expect(page).toHaveURL("/");
  const nav = page.getByRole("navigation");
  await expect(nav.getByRole("link", { name: "Listings", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "My Listings" })).toBeVisible();
  await nav.getByRole("link", { name: "Account" }).click();

  await expect(page).toHaveURL("/account");
  const readout = page.locator("dl");
  await expect(readout).toContainText("Grace Hopper");
  await expect(readout).toContainText("Computer Science");
  await expect(readout).toContainText("2024–2028");
  await expect(readout).toContainText("Student");
  await expect(readout).toContainText(user.email);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Create an account" })).toBeVisible();
  await page.goto("/account");
  await expect(page).toHaveURL("/sign-in");
});

test("the session cookie is httpOnly and lasts only for the browser session", async ({ page, context }) => {
  await signIn(page, await createAccount(page));
  await expect(page).toHaveURL("/");

  const cookie = (await context.cookies()).find((c) => c.name.endsWith("session"));
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.expires).toBe(-1);
  expect(await page.evaluate(() => document.cookie)).not.toContain("session");
});

test("sign-up only accepts school emails", async ({ page }) => {
  await signUp(page, { email: "ada@gmail.com", password: uniquePassword() });

  await expect(page.getByText("Use your school email, e.g. name@lakeheadu.ca.")).toBeVisible();
  await expect(page.getByLabel("School email", { exact: true })).toHaveValue("ada@gmail.com");
});

test("sign-in waits for the email to be confirmed, and can resend the link", async ({ page }) => {
  const user = { email: uniqueEmail(), password: uniquePassword() };
  await signUp(page, user);
  await expect(page.getByText("Check your school inbox")).toBeVisible();

  await signIn(page, user);
  await expect(page.getByText("Confirm your email before signing in")).toBeVisible();
  await page.getByRole("button", { name: "Send a new confirmation link" }).click();
  await expect(page.getByText("Check your school inbox")).toBeVisible();

  // the newest link works
  await confirmEmail(page, user.email);
});

test("a wrong password gets a generic error", async ({ page }) => {
  const user = await createAccount(page);
  await signIn(page, { ...user, password: uniquePassword() });

  await expect(page.locator("form").getByRole("alert")).toHaveText("Email or password is incorrect.");
  await expect(page).toHaveURL("/sign-in");
});

test("a forgotten password can be reset from the emailed link", async ({ page }) => {
  const user = await createAccount(page);

  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL("/forgot-password");
  await page.getByLabel("School email", { exact: true }).fill(user.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("we've sent a link to reset the password")).toBeVisible();

  const newPassword = uniquePassword();
  await page.goto(await emailLink(user.email));
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Set new password" }).click();

  await expect(page).toHaveURL("/sign-in?reset=1");
  await expect(page.getByRole("status")).toHaveText("Password updated. Sign in with your new password.");
  await signIn(page, { ...user, password: newPassword });
  await expect(page).toHaveURL("/");
});

test("an invalid reset link explains what to do", async ({ page }) => {
  await page.goto("/reset-password?token=not-a-real-token");
  await page.getByLabel("New password", { exact: true }).fill(uniquePassword());
  await page.getByRole("button", { name: "Set new password" }).click();

  await expect(page.locator("form").getByRole("alert")).toContainText("invalid or has expired");
  await expect(page.getByRole("link", { name: "Get a new link" })).toBeVisible();
});

test("a form submitted before the page's JavaScript has loaded still goes through", async ({ page }) => {
  // hold back every script until the form has been submitted, like a slow connection would
  let releaseScripts;
  const scriptsHeld = new Promise((resolve) => (releaseScripts = resolve));
  await page.route(
    (url) => url.pathname.endsWith(".js"),
    async (route) => {
      await scriptsHeld;
      await route.continue();
    }
  );

  await page.goto("/sign-in", { waitUntil: "commit" });
  await page.getByLabel("School email", { exact: true }).fill("nobody@lakeheadu.ca");
  await page.getByLabel("Password", { exact: true }).fill(uniquePassword());
  await page.getByLabel("Password", { exact: true }).press("Enter");
  releaseScripts();

  await expect(page.locator("form").getByRole("alert")).toHaveText("Email or password is incorrect.");
  await expect(page.getByLabel("School email", { exact: true })).toHaveValue("nobody@lakeheadu.ca");
  await expect(page).toHaveURL("/sign-in");
});

test("a production build has no dev sign-in", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Developer sign-in" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Admin" })).toHaveCount(0);
});
