import { expect, test } from "@playwright/test";
import { createAccount, signIn } from "./helpers";

async function openAccount(page) {
  await signIn(page, await createAccount(page));
  await expect(page).toHaveURL("/");
  await page.getByRole("navigation").getByRole("link", { name: "Account" }).click();
  await expect(page).toHaveURL("/account");
}

const row = (page, label) => page.locator("dt", { hasText: new RegExp(`^${label}$`) }).locator("+ dd");

test("a member double-clicks fields to edit them, then saves or cancels", async ({ page }) => {
  await openAccount(page);

  // read-only fields can't be edited
  await expect(row(page, "Role").getByRole("button")).toHaveCount(0);
  await expect(row(page, "Institution")).toHaveText("Lakehead University");
  await expect(row(page, "Year")).not.toBeEmpty();

  // nothing to save until something is being edited
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);

  await row(page, "Name").getByRole("button").dblclick();
  await page.getByLabel("First name").fill("Grace");
  await row(page, "Location").getByRole("button").dblclick();
  await page.getByLabel("Location").fill("Thunder Bay campus");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(page.getByText("Profile saved.")).toBeVisible();
  await expect(row(page, "Name")).toContainText("Grace Lovelace");
  await expect(row(page, "Location")).toHaveText("Thunder Bay campus");
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);

  // cancel puts the saved value back
  await row(page, "Location").getByRole("button").dblclick();
  await page.getByLabel("Location").fill("Somewhere else");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(row(page, "Location")).toHaveText("Thunder Bay campus");

  // the keyboard opens a field too
  await row(page, "Studies").getByRole("button").focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Started").selectOption(String(new Date().getFullYear() - 1));
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(row(page, "Studies")).toContainText(`${new Date().getFullYear() - 1}–`);

  await page.reload();
  await expect(row(page, "Name")).toContainText("Grace Lovelace");
  await expect(row(page, "Location")).toHaveText("Thunder Bay campus");
});

test("a member sets their weekly availability in the modal, with a confirmation step", async ({ page }) => {
  await openAccount(page);
  const week = row(page, "Availability");
  await expect(week).toContainText("Not available");

  await week.getByRole("button", { name: "Edit availability" }).click();
  const modal = page.getByRole("dialog", { name: "Availability" });
  const tuesday = modal.getByRole("listitem", { name: "Tuesday" });
  await tuesday.getByRole("button", { name: "+ Add time" }).click();
  await expect(tuesday.getByLabel("Tuesday time 1 from")).toHaveValue("540");
  await tuesday.getByLabel("Tuesday time 1 until").selectOption({ label: "12:00 pm" });
  await tuesday.getByRole("button", { name: "+ Add time" }).click();
  await tuesday.getByLabel("Tuesday time 2 until").selectOption({ label: "3:00 pm" });

  // overlapping times can't be reviewed
  await tuesday.getByLabel("Tuesday time 2 from").selectOption({ label: "11:00 am" });
  await expect(tuesday.getByRole("alert")).toHaveText("Tuesday has times that overlap.");
  await expect(modal.getByRole("button", { name: "Review" })).toBeDisabled();
  await tuesday.getByLabel("Tuesday time 2 from").selectOption({ label: "1:00 pm" });

  await modal.getByRole("listitem", { name: "Friday" }).getByRole("button", { name: "All day" }).click();
  await modal.getByRole("button", { name: "Review" }).click();

  await expect(modal).toContainText("Save this as your weekly availability?");
  await expect(modal).toContainText("9:00 am – 12:00 pm, 1:00 pm – 3:00 pm");
  await modal.getByRole("button", { name: "Save availability" }).click();

  await expect(modal).toBeHidden();
  await expect(page.getByText("Availability saved.")).toBeVisible();
  await expect(week).toContainText("9:00 am – 12:00 pm, 1:00 pm – 3:00 pm");
  await expect(week).toContainText("All day");

  // cancelling leaves the saved week alone
  await week.getByRole("button", { name: "Edit availability" }).click();
  await modal.getByRole("listitem", { name: "Friday" }).getByRole("button", { name: "Clear" }).click();
  await modal.getByRole("button", { name: "Cancel" }).click();
  await expect(week).toContainText("All day");

  await page.reload();
  await expect(week).toContainText("9:00 am – 12:00 pm, 1:00 pm – 3:00 pm");
});
