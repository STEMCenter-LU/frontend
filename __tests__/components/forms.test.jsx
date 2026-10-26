// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DevSignIn, SignInForm, SignUpForm } from "@/app/_components/forms";
import { Notice, ProgramField } from "@/app/_components/fields";
import { devSignIn, resendVerification, signIn, signUp } from "@/controller/auth";

vi.mock("@/controller/auth", () => ({
  signIn: vi.fn(),
  devSignIn: vi.fn(),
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
  await userEvent.type(screen.getByLabelText("Program"), "soft");
  await userEvent.click(screen.getByRole("option", { name: /Software Engineering \(BEng\)/ }));
  await userEvent.selectOptions(screen.getByLabelText("Started"), "2025");
  await userEvent.selectOptions(screen.getByLabelText("Expected to finish"), "2029");
  await userEvent.type(screen.getByLabelText("Password"), "Violet-kettle-42");
}

describe("SignUpForm", () => {
  // the year pickers are relative to today
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-25T12:00:00"));
  });
  afterEach(() => vi.useRealTimers());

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
      program: "Software Engineering (BEng)",
      programQuery: "Software Engineering (BEng)",
      startStudyYear: "2025",
      endStudyYear: "2029",
      password: "Violet-kettle-42",
    });
  });

  test("asks for start and finish years, defaulting to a 4-year program starting this year", () => {
    render(<SignUpForm />);
    expect(screen.getByLabelText("Started").value).toBe("2026");
    expect(screen.getByLabelText("Expected to finish").value).toBe("2030");
    expect(screen.getByLabelText("Started").options[0].value).toBe("2026");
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

describe("ProgramField", () => {
  const options = () => screen.queryAllByRole("option").map((option) => option.firstChild.textContent);

  test("narrows the programs as you type, grouped by type", async () => {
    render(<ProgramField />);
    const input = screen.getByRole("combobox", { name: "Program" });

    await userEvent.click(input);
    expect(options()).toHaveLength(9);
    expect(screen.getByRole("group", { name: "Graduate" })).toBeTruthy();

    await userEvent.type(input, "comp sci");
    expect(options()[0]).toBe("Computer Science (HBSc)");
    expect(screen.queryByRole("option", { name: /Software/ })).toBeNull();

    await userEvent.clear(input);
    await userEvent.type(input, "basket weaving");
    expect(options()).toEqual([]);
    expect(screen.getByRole("status").textContent).toMatch("No STEM Hub program matches");
  });

  test("picks with the keyboard without submitting the form", async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    const { container } = render(
      <form onSubmit={onSubmit}>
        <ProgramField />
      </form>
    );
    const input = screen.getByRole("combobox");

    await userEvent.type(input, "ece{ArrowDown}{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input.value).toBe("Electrical and Computer Engineering (PhD)");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector('input[name="program"]').value).toBe("Electrical and Computer Engineering (PhD)");
  });

  test("tabbing away picks the program when the text narrows to just one", async () => {
    const { container } = render(<ProgramField />);
    const hidden = container.querySelector('input[name="program"]');

    await userEvent.type(screen.getByRole("combobox"), "soft");
    await userEvent.tab();
    expect(hidden.value).toBe("Software Engineering (BEng)");
  });

  test("tabbing away picks nothing when the text still matches several", async () => {
    const { container } = render(<ProgramField />);

    await userEvent.type(screen.getByRole("combobox"), "computer");
    await userEvent.tab();
    expect(container.querySelector('input[name="program"]').value).toBe("");
  });

  test("leaves the program empty until one is picked, and clears it when the text changes", async () => {
    const { container } = render(<ProgramField defaultValue="Software Engineering (BEng)" />);
    const hidden = container.querySelector('input[name="program"]');
    expect(hidden.value).toBe("Software Engineering (BEng)");

    await userEvent.type(screen.getByRole("combobox"), "x");
    expect(hidden.value).toBe("");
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
    await userEvent.type(screen.getByLabelText("Password"), "Violet-kettle-42");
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

describe("DevSignIn", () => {
  test("offers one button per role", () => {
    render(<DevSignIn />);
    const buttons = screen.getAllByRole("button").map((button) => button.textContent);
    expect(buttons).toEqual(["Student", "Moderator", "Admin"]);
  });

  test("sends the clicked button's role", async () => {
    devSignIn.mockResolvedValue({ status: "idle", values: {}, errors: {} });
    render(<DevSignIn />);

    await userEvent.click(screen.getByRole("button", { name: "Admin" }));
    expect(Object.fromEntries(devSignIn.mock.calls[0][1])).toEqual({ role: "admin" });
  });

  test("shows why it couldn't sign in", async () => {
    devSignIn.mockResolvedValue({ status: "error", message: "Dev sign-in is off." });
    render(<DevSignIn />);

    await userEvent.click(screen.getByRole("button", { name: "Student" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Dev sign-in is off.");
  });
});
