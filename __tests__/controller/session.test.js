import { beforeEach, describe, expect, test, vi } from "vitest";
import { getCurrentUser, requireUser, safeReturnPath } from "@/controller/session";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

// the real redirect() throws to stop rendering, same here
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to) => {
    throw new Error(`REDIRECT ${to}`);
  }),
}));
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
        program: "software-engineering-beng",
        startStudyYear: 2025,
        endStudyYear: 2029,
        isAlumni: false,
        roles: ["student", "moderator"],
        suspended: false,
        emailVerified: true,
        school: { name: "Lakehead University" },
      },
    });

    expect(await getCurrentUser()).toEqual({
      id: "u1",
      email: "ada@lakeheadu.ca",
      firstName: "Ada",
      lastName: "Lovelace",
      program: "Software Engineering (BEng)",
      startStudyYear: 2025,
      endStudyYear: 2029,
      isAlumni: false,
      roles: ["student", "moderator"],
      school: "Lakehead University",
      location: null,
      availability: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => ({ day, slots: [] })),
    });
    expect(User.me).toHaveBeenCalledWith("jwt");
  });

  test("shows a populated program by name, and copes with missing optional fields", async () => {
    Session.getToken.mockResolvedValue("jwt");
    User.me.mockResolvedValue({
      success: true,
      user: { _id: "u2", email: "b@lakeheadu.ca", firstName: "B", lastName: "C", program: { _id: "p1", name: "Physics" }, school: "s1" },
    });

    expect(await getCurrentUser()).toMatchObject({
      program: "Physics",
      startStudyYear: null,
      endStudyYear: null,
      isAlumni: false,
      roles: [],
      school: null,
    });
  });

  test("names the school from its id, and passes location and availability on, Monday first", async () => {
    Session.getToken.mockResolvedValue("jwt");
    User.me.mockResolvedValue({
      user: {
        _id: "u3",
        email: "c@lakeheadu.ca",
        firstName: "C",
        lastName: "D",
        school: "lakehead-university",
        location: "Library",
        availability: [
          { day: "tuesday", slots: [{ start: 780, end: 900 }, { start: 540, end: 720 }] },
          { day: "monday", slots: [] },
        ],
      },
    });

    const user = await getCurrentUser();
    expect(user).toMatchObject({ school: "Lakehead University", location: "Library" });
    expect(user.availability).toHaveLength(7);
    expect(user.availability[1]).toEqual({ day: "tuesday", slots: [{ start: 540, end: 720 }, { start: 780, end: 900 }] });
  });

  test("is null when the backend rejects the token", async () => {
    Session.getToken.mockResolvedValue("expired");
    User.me.mockRejectedValue(new ApiError("Sign in to continue.", 401));
    expect(await getCurrentUser()).toBeNull();
  });

  test("is null when the backend can't find the signed-in account", async () => {
    Session.getToken.mockResolvedValue("stale");
    User.me.mockRejectedValue(new ApiError("Not Found", 404));
    expect(await getCurrentUser()).toBeNull();
  });

  test("lets other backend failures through", async () => {
    Session.getToken.mockResolvedValue("jwt");
    User.me.mockRejectedValue(new ApiError("Something went wrong", 500));
    await expect(getCurrentUser()).rejects.toThrow("Something went wrong");
  });
});

describe("requireUser", () => {
  test("sends visitors without a session to sign in", async () => {
    Session.getToken.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("REDIRECT /sign-in");
  });

  test("gives member pages the signed-in user", async () => {
    Session.getToken.mockResolvedValue("jwt");
    User.me.mockResolvedValue({ user: { _id: "u1", email: "ada@lakeheadu.ca", firstName: "Ada", lastName: "Lovelace" } });
    expect(await requireUser()).toMatchObject({ id: "u1", email: "ada@lakeheadu.ca" });
  });
});

describe("requireUser with a return path", () => {
  test("sends them to sign in with it, to come back after", async () => {
    Session.getToken.mockResolvedValue(null);
    await expect(requireUser("/listings/l1")).rejects.toThrow("REDIRECT /sign-in?next=%2Flistings%2Fl1");
  });
});

describe("safeReturnPath", () => {
  test.each([
    ["/listings/l1", "/listings/l1"],
    ["/my-listings?page=2", "/my-listings?page=2"],
    ["//evil.example", null],
    ["/\\evil.example", null],
    ["https://evil.example", null],
    ["javascript:alert(1)", null],
    ["", null],
    [undefined, null],
  ])("%j => %j", (next, expected) => {
    expect(safeReturnPath(next)).toBe(expected);
  });
});
