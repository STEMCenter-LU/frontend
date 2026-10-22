import { beforeEach, describe, expect, test, vi } from "vitest";
import { getCurrentUser } from "@/controller/session";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

vi.mock("@/model/user", () => ({ User: { me: vi.fn() } }));
vi.mock("@/model/session", () => ({ Session: { getToken: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());

describe("getCurrentUser", () => {
  test("is null without a session cookie, and doesn't call the backend", async () => {
    Session.getToken.mockResolvedValue(null);
    expect(await getCurrentUser()).toBeNull();
    expect(User.me).not.toHaveBeenCalled();
  });

  test("gives views only the profile fields they need", async () => {
    Session.getToken.mockResolvedValue("jwt");
    User.me.mockResolvedValue({
      user: {
        _id: "u1",
        email: "ada@lakeheadu.ca",
        firstName: "Ada",
        lastName: "Lovelace",
        program: "Software Engineering",
        year: 2,
        role: "student",
        emailVerified: true,
        school: { name: "Lakehead University" },
      },
    });

    expect(await getCurrentUser()).toEqual({
      id: "u1",
      email: "ada@lakeheadu.ca",
      firstName: "Ada",
      lastName: "Lovelace",
      program: "Software Engineering",
      year: 2,
      role: "student",
      school: "Lakehead University",
    });
    expect(User.me).toHaveBeenCalledWith("jwt");
  });

  test("is null when the backend rejects the token", async () => {
    Session.getToken.mockResolvedValue("expired");
    User.me.mockRejectedValue(new ApiError("Sign in to continue.", 401));
    expect(await getCurrentUser()).toBeNull();
  });

  test("lets other backend failures through", async () => {
    Session.getToken.mockResolvedValue("jwt");
    User.me.mockRejectedValue(new ApiError("Something went wrong", 500));
    await expect(getCurrentUser()).rejects.toThrow("Something went wrong");
  });
});
