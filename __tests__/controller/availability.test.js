import { describe, expect, test } from "vitest";
import { checkWeek, describeSlots, formatTime, nextSlot, normalizeWeek, timeOptions } from "@/controller/availability";

const empty = () => normalizeWeek([]);
const withDay = (index, slots) => empty().map((day, i) => (i === index ? { ...day, slots } : day));

describe("normalizeWeek", () => {
  test("always seven days, Monday first, slots sorted, whatever the backend sends", () => {
    const week = normalizeWeek([{ day: "sunday", slots: [{ start: 600, end: 660 }, { start: 0, end: 60 }] }]);
    expect(week.map((day) => day.day)).toEqual(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]);
    expect(week[6].slots).toEqual([{ start: 0, end: 60 }, { start: 600, end: 660 }]);
    expect(normalizeWeek(undefined).every((day) => day.slots.length === 0)).toBe(true);
  });
});

describe("times", () => {
  test.each([
    [0, "12:00 am"],
    [30, "12:30 am"],
    [540, "9:00 am"],
    [720, "12:00 pm"],
    [1350, "10:30 pm"],
    [1440, "midnight"],
  ])("%i minutes => %s", (minutes, text) => {
    expect(formatTime(minutes)).toBe(text);
  });

  test("the pickers go from midnight to midnight every half hour", () => {
    const options = timeOptions();
    expect(options).toHaveLength(49);
    expect(options[0]).toEqual({ value: 0, label: "12:00 am" });
    expect(options.at(-1)).toEqual({ value: 1440, label: "midnight" });
  });

  test("describes a day", () => {
    expect(describeSlots([])).toBe("Not available");
    expect(describeSlots([{ start: 0, end: 1440 }])).toBe("All day");
    expect(describeSlots([{ start: 540, end: 720 }, { start: 780, end: 1440 }])).toBe("9:00 am – 12:00 pm, 1:00 pm – midnight");
  });

  test("a new time is 9 to 5 on an empty day, then the hour after the last one, and none past midnight", () => {
    expect(nextSlot([])).toEqual({ start: 540, end: 1020 });
    expect(nextSlot([{ start: 540, end: 600 }])).toEqual({ start: 600, end: 660 });
    expect(nextSlot([{ start: 1410, end: 1440 }])).toBeNull();
    expect(nextSlot([{ start: 1380, end: 1410 }])).toEqual({ start: 1410, end: 1440 });
  });
});

describe("checkWeek", () => {
  test("a good week has no errors, and comes back sorted", () => {
    const { week, errors } = checkWeek(withDay(1, [{ start: 780, end: 900 }, { start: 540, end: 720 }]));
    expect(errors).toEqual({});
    expect(week[1].slots).toEqual([{ start: 540, end: 720 }, { start: 780, end: 900 }]);
  });

  test.each([
    ["overlap", [{ start: 540, end: 720 }, { start: 600, end: 660 }], "Tuesday has times that overlap."],
    ["end before start", [{ start: 720, end: 540 }], "On Tuesday, each time has to end after it starts."],
    ["zero length", [{ start: 540, end: 540 }], "On Tuesday, each time has to end after it starts."],
    ["past midnight", [{ start: 540, end: 1500 }], "Tuesday's times must be between midnight and midnight."],
    ["off the quarter hour", [{ start: 541, end: 600 }], "Tuesday's times must be between midnight and midnight."],
    ["too many", Array.from({ length: 13 }, (_, i) => ({ start: i * 60, end: i * 60 + 30 })), "Tuesday can have up to 12 times."],
  ])("flags %s", (_, slots, message) => {
    expect(checkWeek(withDay(1, slots)).errors).toEqual({ tuesday: message });
  });

  test("back-to-back times are fine", () => {
    expect(checkWeek(withDay(0, [{ start: 540, end: 600 }, { start: 600, end: 660 }])).errors).toEqual({});
  });
});
