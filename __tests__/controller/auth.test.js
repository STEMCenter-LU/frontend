import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { redirect } from "next/navigation";
import { devSignIn, resetPassword, signIn, signOut, signUp } from "@/controller/auth";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }),
}));
// the real redirect() throws to stop the action, same here
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to) => {
    throw new Error(`REDIRECT ${to}`);
  }),
}));
vi.mock("@/model/user", () => ({
  User: { login: vi.fn(), devLogin: vi.fn(), register: vi.fn(), logout: vi.fn(), resetPassword: vi.fn() },
}));
vi.mock("@/model/session", () => ({
  Session: { getToken: vi.fn(), setToken: vi.fn(), clear: vi.fn() },
}));

function form(fields) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeEach(() => vi.clearAllMocks());

describe("signIn", () => {
  test("stores the session and goes home", async () => {
    User.login.mockResolvedValue({ token: "jwt" });

    await expect(signIn(null, form({ email: " ada@lakeheadu.ca ", password: "pw" }))).rejects.toThrow("REDIRECT /");
    expect(User.login).toHaveBeenCalledWith("ada@lakeheadu.ca", "pw", "203.0.113.7");
    expect(Session.setToken).toHaveBeenCalledWith("jwt");
  });

  test("flags an unconfirmed email so the view can offer a new link", async () => {
    User.login.mockRejectedValue(new ApiError("Confirm your email", 403, { code: "EMAIL_UNVERIFIED" }));

    const state = await signIn(null, form({ email: "ada@lakeheadu.ca", password: "pw" }));
    expect(state).toEqual({ status: "unverified", message: "Confirm your email", values: { email: "ada@lakeheadu.ca" } });
    expect(Session.setToken).not.toHaveBeenCalled();
  });

  test("shows the backend's message and keeps the email, never the password", async () => {
    User.login.mockRejectedValue(new ApiError("Email or password is incorrect.", 401));

    const state = await signIn(null, form({ email: "ada@lakeheadu.ca", password: "pw" }));
    expect(state).toMatchObject({ status: "error", message: "Email or password is incorrect." });
    expect(state.values).toEqual({ email: "ada@lakeheadu.ca" });
  });

  test("gives a friendly message when the backend is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    User.login.mockRejectedValue(new TypeError("fetch failed"));

    const state = await signIn(null, form({ email: "ada@lakeheadu.ca", password: "pw" }));
    expect(state.message).toMatch(/Can't reach STEM Center/);
  });
});

describe("devSignIn", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("signs in as the dev account for the clicked role and goes home", async () => {
    vi.stubEnv("NODE_ENV", "development");
    User.devLogin.mockResolvedValue({ token: "jwt" });

    await expect(devSignIn(null, form({ role: "admin" }))).rejects.toThrow("REDIRECT /");
    expect(User.devLogin).toHaveBeenCalledWith("admin");
    expect(Session.setToken).toHaveBeenCalledWith("jwt");
  });

  test("says how to switch it on when the backend has it off", async () => {
    vi.stubEnv("NODE_ENV", "development");
    User.devLogin.mockRejectedValue(new ApiError("Not found", 404));

    const state = await devSignIn(null, form({ role: "student" }));
    expect(state).toEqual({ status: "error", message: "Dev sign-in is off. Set DEV_LOGIN=true in the backend's .env." });
    expect(Session.setToken).not.toHaveBeenCalled();
  });

  test.each(["production", "test"])("refuses to run when NODE_ENV is %s", async (nodeEnv) => {
    vi.stubEnv("NODE_ENV", nodeEnv);

    await expect(devSignIn(null, form({ role: "admin" }))).rejects.toThrow("only available in development");
    expect(User.devLogin).not.toHaveBeenCalled();
    expect(Session.setToken).not.toHaveBeenCalled();
  });
});

describe("signUp", () => {
  const fields = {
    email: "ada@lakeheadu.ca",
    firstName: " Ada ",
    lastName: "Lovelace",
    program: "Software Engineering",
    year: "2",
    password: "Violet-kettle-42",
  };

  test("sends a trimmed profile with a numeric year", async () => {
    User.register.mockResolvedValue({ message: "Check your school inbox" });

    const state = await signUp(null, form(fields));
    expect(User.register).toHaveBeenCalledWith(
      { ...fields, firstName: "Ada", program: "Software Engineering (BEng)", year: 2 },
      "203.0.113.7"
    );
    expect(state.status).toBe("sent");
    expect(state.values.password).toBeUndefined();
  });

  test("only accepts a program from the bank", async () => {
    const state = await signUp(null, form({ ...fields, program: "Underwater Basket Weaving" }));
    expect(User.register).not.toHaveBeenCalled();
    expect(state.status).toBe("error");
    expect(state.errors).toEqual({ program: "Choose your program from the list." });
    expect(state.values.program).toBe("Underwater Basket Weaving");
  });

  test("falls back to the typed program text when the picker hadn't hydrated", async () => {
    User.register.mockResolvedValue({ message: "Check your school inbox" });

    await signUp(null, form({ ...fields, program: "", programQuery: "computer science (hbsc)" }));
    expect(User.register.mock.calls[0][0].program).toBe("Computer Science (HBSc)");
  });

  test("only accepts years 1 to 4", async () => {
    for (const year of ["0", "5", "6", ""]) {
      const state = await signUp(null, form({ ...fields, year }));
      expect(state.errors).toEqual({ year: "Choose a year from 1 to 4." });
    }
    expect(User.register).not.toHaveBeenCalled();
  });

  test("checks the password rules before calling the backend", async () => {
    const state = await signUp(null, form({ ...fields, password: "short1!" }));
    expect(User.register).not.toHaveBeenCalled();
    expect(state.errors).toEqual({ password: "Password needs at least 8 characters and one uppercase letter." });
    expect(state.values.password).toBeUndefined();
  });

  test("passes field errors back to the form", async () => {
    User.register.mockRejectedValue(
      new ApiError("Use your school email", 400, { errors: { email: "Use your school email" } })
    );

    const state = await signUp(null, form(fields));
    expect(state.errors).toEqual({ email: "Use your school email" });
    expect(state.values.firstName).toBe("Ada");
  });
});

test("signOut revokes the token on the backend, clears the cookie, and goes to sign in", async () => {
  Session.getToken.mockResolvedValue("jwt");
  User.logout.mockRejectedValue(new Error("already revoked"));

  await expect(signOut()).rejects.toThrow("REDIRECT /sign-in");
  expect(User.logout).toHaveBeenCalledWith("jwt");
  expect(Session.clear).toHaveBeenCalled();
});

test("resetPassword sends people to sign in with a success flag", async () => {
  User.resetPassword.mockResolvedValue({});

  await expect(resetPassword(null, form({ token: "tok", password: "Violet-kettle-42" }))).rejects.toThrow(
    "REDIRECT /sign-in?reset=1"
  );
  expect(User.resetPassword).toHaveBeenCalledWith("tok", "Violet-kettle-42", "203.0.113.7");
  expect(redirect).toHaveBeenCalledWith("/sign-in?reset=1");
});

test("resetPassword checks the password rules before calling the backend", async () => {
  const state = await resetPassword(null, form({ token: "tok", password: "Password1" }));
  expect(User.resetPassword).not.toHaveBeenCalled();
  expect(state.errors).toEqual({ password: "Password needs one special character (e.g. ! @ # $)." });
});
