// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignInForm, SignUpForm } from "@/app/_components/forms";
import { Notice } from "@/app/_components/fields";
import { resendVerification, signIn, signUp } from "@/controller/auth";

vi.mock("@/controller/auth", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  resendVerification: vi.fn(),
  confirmEmail: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
}));

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

async function fillSignUp() {
  await userEvent.type(screen.getByLabelText("School email"), "ada@lakeheadu.ca");
  await userEvent.type(screen.getByLabelText("First name"), "Ada");
  await userEvent.type(screen.getByLabelText("Last name"), "Lovelace");
  await userEvent.type(screen.getByLabelText("Program"), "Software Engineering");
  await userEvent.selectOptions(screen.getByLabelText("Year"), "2");
  await userEvent.type(screen.getByLabelText("Password"), "violet kettle under glass");
}

describe("SignUpForm", () => {
  test("submits every field to the sign-up action", async () => {
    signUp.mockResolvedValue({ status: "idle", values: {}, errors: {} });
    render(<SignUpForm />);

    await fillSignUp();
    await userEvent.click(screen.getByRole("button", { name: /Create account/ }));

    const data = signUp.mock.calls[0][1];
    expect(Object.fromEntries(data)).toEqual({
      email: "ada@lakeheadu.ca",
      firstName: "Ada",
      lastName: "Lovelace",
      program: "Software Engineering",
      year: "2",
      password: "violet kettle under glass",
    });
  });

  test("shows field errors from the controller next to the field", async () => {
    signUp.mockResolvedValue({
      status: "error",
      message: "Use your school email.",
      errors: { email: "Use your school email, e.g. name@lakeheadu.ca." },
      values: { email: "ada@gmail.com" },
    });
    render(<SignUpForm />);

    await fillSignUp();
    await userEvent.click(screen.getByRole("button", { name: /Create account/ }));

    expect(await screen.findByText("Use your school email, e.g. name@lakeheadu.ca.")).toBeTruthy();
    expect(screen.getByLabelText("School email").value).toBe("ada@gmail.com");
  });

  test("switches to the check-your-inbox screen once sent", async () => {
    signUp.mockResolvedValue({ status: "sent", message: "Check your school inbox.", values: { email: "ada@lakeheadu.ca" } });
    resendVerification.mockResolvedValue({ status: "sent", values: {} });
    render(<SignUpForm />);

    await fillSignUp();
    await userEvent.click(screen.getByRole("button", { name: /Create account/ }));

    expect(await screen.findByText("Check your school inbox.")).toBeTruthy();
    expect(screen.getByText("ada@lakeheadu.ca")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Resend the link" }));
    expect(await screen.findByText("Sent again.")).toBeTruthy();
  });
});

describe("SignInForm", () => {
  test("shows the error and keeps the email after a failed sign-in", async () => {
    signIn.mockResolvedValue({ status: "error", message: "Email or password is incorrect.", values: { email: "ada@lakeheadu.ca" } });
    render(<SignInForm />);

    await userEvent.type(screen.getByLabelText("School email"), "ada@lakeheadu.ca");
    await userEvent.type(screen.getByLabelText("Password"), "wrong password here");
    await userEvent.click(screen.getByRole("button", { name: /Sign in/ }));

    expect((await screen.findByRole("alert")).textContent).toBe("Email or password is incorrect.");
    expect(screen.getByLabelText("School email").value).toBe("ada@lakeheadu.ca");
  });

  test("offers a new confirmation link for an unconfirmed email", async () => {
    signIn.mockResolvedValue({ status: "unverified", message: "Confirm your email first.", values: { email: "ada@lakeheadu.ca" } });
    resendVerification.mockResolvedValue({ status: "sent", message: "Check your school inbox.", values: {} });
    render(<SignInForm />);

    await userEvent.type(screen.getByLabelText("School email"), "ada@lakeheadu.ca");
    await userEvent.type(screen.getByLabelText("Password"), "violet kettle under glass");
    await userEvent.click(screen.getByRole("button", { name: /Sign in/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Send a new confirmation link" }));

    expect(Object.fromEntries(resendVerification.mock.calls[0][1])).toEqual({ email: "ada@lakeheadu.ca" });
    expect(await screen.findByText("Check your school inbox.")).toBeTruthy();
  });

  test("shows a notice passed in by the page, e.g. after a reset", () => {
    render(<SignInForm notice={<Notice tone="success">Password updated.</Notice>} />);
    expect(screen.getByRole("status").textContent).toBe("Password updated.");
  });
});
