import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";

export function uniqueEmail() {
  return `e2e-${crypto.randomBytes(5).toString("hex")}@lakeheadu.ca`;
}

// random tail => never in a breach list; uppercase, number and special character for the password rules
export function uniquePassword() {
  return `Amber-lantern-7-${crypto.randomBytes(3).toString("hex")}`;
}

// the link in the latest email the backend "sent" to this address
export async function emailLink(to) {
  let link = null;
  await expect
    .poll(() => {
      link = readOutbox().findLast((email) => email.to === to)?.url ?? null;
      return link;
    })
    .toBeTruthy();
  return new URL(link).pathname + new URL(link).search;
}

function readOutbox() {
  try {
    return readFileSync(process.env.E2E_OUTBOX, "utf8")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

export async function signUp(page, { email, password, firstName = "Ada", lastName = "Lovelace", program = "Software Engineering (BEng)", startStudyYear, endStudyYear }) {
  await page.goto("/sign-up");
  await page.getByLabel("School email", { exact: true }).fill(email);
  await page.getByLabel("First name", { exact: true }).fill(firstName);
  await page.getByLabel("Last name", { exact: true }).fill(lastName);
  await page.getByRole("combobox", { name: "Program" }).fill(program);
  await page.getByRole("option", { name: program }).click();
  if (startStudyYear) await page.getByLabel("Started", { exact: true }).selectOption(startStudyYear);
  if (endStudyYear) await page.getByLabel("Expected to finish", { exact: true }).selectOption(endStudyYear);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
}

export async function confirmEmail(page, email) {
  await page.goto(await emailLink(email));
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(page.getByRole("status")).toContainText("Email confirmed");
}

export async function signIn(page, { email, password }) {
  await page.goto("/sign-in");
  await page.getByLabel("School email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function createAccount(page) {
  const user = { email: uniqueEmail(), password: uniquePassword() };
  await signUp(page, user);
  await expect(page.getByText("Check your school inbox")).toBeVisible();
  await confirmEmail(page, user.email);
  return user;
}
