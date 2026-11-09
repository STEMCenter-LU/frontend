import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SignInLayout from "@/app/login/page";

const push = jest.fn();
const refresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
  useSearchParams: () => ({ get: () => null }),
}));

// fake fetch response: the form only uses res.ok and res.text()
function reply(ok, body) {
  return { ok, status: ok ? 200 : 400, text: async () => (typeof body === "string" ? body : JSON.stringify(body ?? {})) };
}

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
});

async function openSignUp(user) {
  await user.click(screen.getByRole("button", { name: /need an account/i }));
}

async function fillSignUp(user, { email = "sam@lakeheadu.ca", password = "hunter22", confirm = "hunter22" } = {}) {
  await user.type(screen.getByLabelText(/^email$/i), email);
  await user.type(screen.getByLabelText(/^password$/i), password);
  await user.type(screen.getByLabelText(/confirm password/i), confirm);
  await user.type(screen.getByLabelText(/first name/i), "Sam");
  await user.type(screen.getByLabelText(/last name/i), "Lee");
  await user.type(screen.getByLabelText(/start year/i), "2024");
  await user.type(screen.getByLabelText(/end year/i), "2028");
}

describe("sign in", () => {
  test("shows only email and password by default", () => {
    render(<SignInLayout />);
    expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/confirm password/i)).not.toBeInTheDocument();
  });

  test("POSTs credentials to /api/auth/login, then goes home and refreshes", async () => {
    fetch.mockResolvedValue(reply(true));
    const user = userEvent.setup();
    render(<SignInLayout />);

    await user.type(screen.getByLabelText(/^email$/i), "sam@lakeheadu.ca");
    await user.type(screen.getByLabelText(/^password$/i), "hunter22");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/auth/login");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ email: "sam@lakeheadu.ca", password: "hunter22" });
    expect(push).toHaveBeenCalledWith("/");
    expect(refresh).toHaveBeenCalled();
  });

  test("shows the service's message and stays put on a bad login", async () => {
    fetch.mockResolvedValue(reply(false, { error: "Invalid email or password." }));
    const user = userEvent.setup();
    render(<SignInLayout />);

    await user.type(screen.getByLabelText(/^email$/i), "sam@lakeheadu.ca");
    await user.type(screen.getByLabelText(/^password$/i), "wrong");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  test("shows a fallback message when the error body is empty", async () => {
    fetch.mockResolvedValue({ ok: false, status: 500, text: async () => "" });
    const user = userEvent.setup();
    render(<SignInLayout />);

    await user.type(screen.getByLabelText(/^email$/i), "sam@lakeheadu.ca");
    await user.type(screen.getByLabelText(/^password$/i), "x");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText("Something went wrong (500)")).toBeInTheDocument();
  });
});

describe("register (US-01)", () => {
  test("toggling shows the sign-up fields, and toggling back hides them", async () => {
    const user = userEvent.setup();
    render(<SignInLayout />);

    await openSignUp(user);
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /have an account/i }));
    expect(screen.queryByLabelText(/confirm password/i)).not.toBeInTheDocument();
  });

  test("AC1: POSTs a valid registration with numeric years, then goes home", async () => {
    fetch.mockResolvedValue(reply(true));
    const user = userEvent.setup();
    render(<SignInLayout />);

    await openSignUp(user);
    await fillSignUp(user);
    await user.click(screen.getByRole("button", { name: /^sign up$/i }));

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/auth/register");
    expect(JSON.parse(options.body)).toEqual({
      email: "sam@lakeheadu.ca",
      password: "hunter22",
      firstName: "Sam",
      lastName: "Lee",
      startStudyYear: 2024,
      endStudyYear: 2028,
    });
    expect(push).toHaveBeenCalledWith("/");
  });

  test("AC2: shows the rejection for a non-lakehead email and does not continue", async () => {
    fetch.mockResolvedValue(
      reply(false, { error: "Email domain does not match any registered school" })
    );
    const user = userEvent.setup();
    render(<SignInLayout />);

    await openSignUp(user);
    await fillSignUp(user, { email: "sam@gmail.com" });
    await user.click(screen.getByRole("button", { name: /^sign up$/i }));

    expect(
      await screen.findByText("Email domain does not match any registered school")
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  test("AC3: shows the already-registered message for a duplicate email", async () => {
    fetch.mockResolvedValue(reply(false, { error: "This email address is already registered." }));
    const user = userEvent.setup();
    render(<SignInLayout />);

    await openSignUp(user);
    await fillSignUp(user);
    await user.click(screen.getByRole("button", { name: /^sign up$/i }));

    expect(await screen.findByText("This email address is already registered.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  test("rejects mismatched passwords without calling the API", async () => {
    const user = userEvent.setup();
    render(<SignInLayout />);

    await openSignUp(user);
    await fillSignUp(user, { confirm: "different" });
    await user.click(screen.getByRole("button", { name: /^sign up$/i }));

    expect(screen.getByText("Passwords don't match")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});