import { expect, test } from "vitest";
import { Elective } from "@/model/elective";

test("has the five calendar types", () => {
  expect(Elective.types().map((t) => `${t.id}: ${t.name}`)).toEqual([
    "A: Humanities",
    "B: Social Sciences",
    "C: Engineering, Mathematical and Natural Sciences",
    "D: Health and Behavioural Sciences",
    "E: Indigenous Content",
  ]);
  expect(Elective.calendar().name).toMatch(/^Lakehead \d{4}-\d{4}$/);
});

test("every course has a subject, a four-digit number and a title", () => {
  for (const { id } of Elective.types()) {
    const courses = Elective.findByType(id);
    expect(courses.length).toBeGreaterThan(0);
    for (const course of courses) {
      expect(course.number).toMatch(/^\d{4}$/);
      expect(course.subject).toBeTruthy();
      expect(course.title).toBeTruthy();
      expect(course.code).toBe(`${course.subject} ${course.number}`);
    }
  }
});

test("looks courses up by type and by code", () => {
  expect(Elective.findByType("e").some((c) => c.code === "Anthropology 1034")).toBe(true);
  expect(Elective.typesOf("anthropology  1034")).toContain("E");
  expect(Elective.findByType("Z")).toEqual([]);
  expect(Elective.typesOf("Nothing 0000")).toEqual([]);
});
