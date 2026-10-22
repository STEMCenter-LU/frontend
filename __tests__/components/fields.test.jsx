// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Field, Notice, PasswordField, SubmitButton } from "@/app/_components/fields";

afterEach(cleanup);

describe("Field", () => {
  test("links the label and the error message to the input", () => {
    render(<Field label="School email" name="email" error="Use your school email." />);

    const input = screen.getByLabelText("School email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("field-email-error");
    expect(document.getElementById("field-email-error").textContent).toBe("Use your school email.");
  });
});

describe("PasswordField", () => {
  test("toggles between hidden and visible", async () => {
    render(<PasswordField />);
    const input = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", { name: "Show" });

    expect(input.type).toBe("password");
    await userEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(toggle.textContent).toBe("Hide");
  });

  test("counts toward 15 characters when choosing a new password", async () => {
    render(<PasswordField isNew />);
    const input = screen.getByLabelText("Password");

    expect(screen.getByText("0/15")).toBeTruthy();
    await userEvent.type(input, "violet kettle");
    expect(screen.getByText("13/15")).toBeTruthy();
    expect(input.getAttribute("autocomplete")).toBe("new-password");
    expect(input.getAttribute("aria-describedby")).toBe("field-password-hint");
  });

  test("has no meter when signing in", () => {
    render(<PasswordField />);
    expect(screen.queryByText("0/15")).toBeNull();
    expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe("current-password");
  });
});

test("SubmitButton shows progress and can't be pressed twice", () => {
  render(
    <SubmitButton pending pendingLabel="Signing in">
      Sign in
    </SubmitButton>
  );
  const button = screen.getByRole("button");
  expect(button.disabled).toBe(true);
  expect(button.textContent).toContain("Signing in…");
});

test("Notice announces errors as alerts and everything else as status", () => {
  render(
    <>
      <Notice tone="error">Wrong password</Notice>
      <Notice tone="success">Email confirmed</Notice>
    </>
  );
  expect(screen.getByRole("alert").textContent).toBe("Wrong password");
  expect(screen.getByRole("status").textContent).toBe("Email confirmed");
});
