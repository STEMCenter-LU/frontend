import { beforeEach, describe, expect, test, vi } from "vitest";
import { refresh } from "next/cache";
import { getAccount, updateAvailability, updateProfile, yearOfStudy } from "@/controller/account";
import { requireUser } from "@/controller/session";
import { normalizeWeek } from "@/controller/availability";
import { User } from "@/model/user";
import { Session } from "@/model/session";
import { ApiError } from "@/model/api";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/controller/session", () => ({ requireUser: vi.fn() }));
vi.mock("@/model/user", () => ({ User: { update: vi.fn() } }));
vi.mock("@/model/session", () => ({ Session: { getToken: vi.fn() } }));

const form = (fields) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

const ada = { id: "u1", firstName: "Ada", lastName: "Lovelace", startStudyYear: 2024, endStudyYear: 2028, roles: ["student"] };

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(ada);
  Session.getToken.mockResolvedValue("jwt");
  User.update.mockResolvedValue({ success: true, user: {} });
});

describe("yearOfStudy", () => {
  test.each([
    ["2026-10-25", 2024, 2028, "3rd year"],
    ["2026-08-31", 2024, 2028, "2nd year"], // the academic year turns over in September
    ["2026-09-01", 2026, 2030, "1st year"],
    ["2026-05-01", 2026, 2030, "Starting September 2026"],
    ["2026-10-25", 2015, 2019, "Alumni, finished 2019"],
    ["2026-09-15", 2022, 2026, "Alumni, finished 2026"],
    ["2026-04-15", 2022, 2026, "4th year"],
    ["2034-10-01", 2024, 2040, "11th year"],
  ])("on %s, started %i, finishing %i => %s", (date, startStudyYear, endStudyYear, text) => {
    expect(yearOfStudy({ startStudyYear, endStudyYear }, new Date(`${date}T12:00:00`))).toBe(text);
  });

  test("no start year => nothing to show", () => {
    expect(yearOfStudy({})).toBeNull();
  });
});

describe("getAccount", () => {
  test("adds the year of study and keeps the member's own years pickable", async () => {
    requireUser.mockResolvedValue({ ...ada, startStudyYear: 2010, endStudyYear: 2014 });
    const account = await getAccount(new Date("2026-10-25T12:00:00"));
    expect(account.year).toBe("Alumni, finished 2014");
    expect(account.studyYearOptions.start).toContain(2010);
    expect(account.studyYearOptions.start[0]).toBe(2026);
    expect(account.studyYearOptions.end).toContain(2014);
  });
});

describe("updateProfile", () => {
  test("sends only the fields being edited, the program as its id", async () => {
    const state = await updateProfile(null, form({ firstName: " Grace ", lastName: "Hopper", program: "Computer Science (HBSc)", location: " Library " }));

    expect(state).toEqual({ status: "saved", message: "Profile saved." });
    expect(User.update).toHaveBeenCalledWith({ firstName: "Grace", lastName: "Hopper", program: "computer-science-hbsc", location: "Library" }, "jwt");
    expect(refresh).toHaveBeenCalled();
  });

  test("an empty location clears it", async () => {
    await updateProfile(null, form({ location: "" }));
    expect(User.update).toHaveBeenCalledWith({ location: "" }, "jwt");
  });

  test("study years are checked as a pair", async () => {
    const state = await updateProfile(null, form({ startStudyYear: "2026", endStudyYear: "2025" }));
    expect(state).toMatchObject({ status: "error", errors: { endStudyYear: "Finish can't be before you started." } });
    expect(User.update).not.toHaveBeenCalled();
  });

  test("every field problem at once, nothing sent", async () => {
    const state = await updateProfile(null, form({ firstName: "", program: "Basket weaving", location: "x".repeat(101) }));
    expect(Object.keys(state.errors)).toEqual(["firstName", "program", "location"]);
    expect(state.values.program).toBe("Basket weaving");
    expect(User.update).not.toHaveBeenCalled();
  });

  test("passes the backend's field errors through", async () => {
    User.update.mockRejectedValue(new ApiError("Enter your first name (up to 50 characters).", 400, { errors: { firstName: "Enter your first name (up to 50 characters)." } }));
    const state = await updateProfile(null, form({ firstName: "Ada" }));
    expect(state).toMatchObject({ status: "error", errors: { firstName: expect.any(String) } });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("updateAvailability", () => {
  const week = normalizeWeek([{ day: "monday", slots: [{ start: 600, end: 720 }, { start: 540, end: 600 }] }]);

  test("checks the week and sends it, Monday first with sorted times", async () => {
    const state = await updateAvailability(null, form({ availability: JSON.stringify(week) }));

    expect(state).toEqual({ status: "saved", message: "Availability saved." });
    const sent = User.update.mock.calls[0][0].availability;
    expect(sent).toHaveLength(7);
    expect(sent[0]).toEqual({ day: "monday", slots: [{ start: 540, end: 600 }, { start: 600, end: 720 }] });
    expect(refresh).toHaveBeenCalled();
  });

  test("won't send overlapping times", async () => {
    const bad = normalizeWeek([{ day: "friday", slots: [{ start: 540, end: 720 }, { start: 600, end: 660 }] }]);
    const state = await updateAvailability(null, form({ availability: JSON.stringify(bad) }));
    expect(state).toMatchObject({ status: "error", message: "Friday has times that overlap." });
    expect(User.update).not.toHaveBeenCalled();
  });

  test("copes with a garbled form", async () => {
    expect((await updateAvailability(null, form({ availability: "{nope" }))).status).toBe("error");
    expect(User.update).not.toHaveBeenCalled();
  });
});
