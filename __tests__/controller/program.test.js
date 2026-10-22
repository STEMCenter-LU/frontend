import { describe, expect, test } from "vitest";
import { findProgram, PROGRAM_YEARS, searchPrograms } from "@/controller/program";

const labels = (query) => searchPrograms(query).flatMap((group) => group.programs.map((p) => p.label));

describe("searchPrograms", () => {
  test("lists every program, grouped by type, when nothing is typed", () => {
    const groups = searchPrograms("");
    expect(groups.map((g) => g.label)).toEqual(["Undergraduate", "Graduate"]);
    expect(groups.flatMap((g) => g.programs)).toHaveLength(9);
  });

  test("narrows by the start of any word, ignoring case and punctuation", () => {
    expect(labels("soft")).toEqual(["Software Engineering (BEng)"]);
    expect(labels("SOFTWARE-eng.")).toEqual(["Software Engineering (BEng)"]);
    expect(labels("mech")).toEqual(["Mechatronics Engineering (BEng)"]);
    expect(labels("phd")).toEqual(["Electrical and Computer Engineering (PhD)"]);
  });

  test("matches short forms students type", () => {
    expect(labels("cs")).toEqual([
      "Computer Science (HBSc)",
      "Computer Science (MSc, Course)",
      "Computer Science (MSc, Project)",
      "Computer Science (MSc, Thesis)",
    ]);
    expect(labels("ece")).toEqual(["Electrical and Computer Engineering (MSc, Thesis)", "Electrical and Computer Engineering (PhD)"]);
  });

  test("matches the type and credential", () => {
    expect(searchPrograms("grad").map((g) => g.type)).toEqual(["graduate"]);
    expect(labels("bachelor of engineering")).toEqual([
      "Electrical Engineering (BEng)",
      "Mechatronics Engineering (BEng)",
      "Software Engineering (BEng)",
    ]);
  });

  test("puts programs whose name starts with the query first", () => {
    expect(labels("elec")[0]).toBe("Electrical Engineering (BEng)");
  });

  test("forgives one typo, but only when nothing matches as typed", () => {
    expect(labels("sofware")).toEqual(["Software Engineering (BEng)"]);
    expect(labels("beng")).not.toContain("Electrical and Computer Engineering (PhD)");
  });

  test("returns nothing for text that names no program", () => {
    expect(searchPrograms("basket weaving")).toEqual([]);
  });
});

describe("findProgram", () => {
  test("accepts a full label or id", () => {
    expect(findProgram("Computer Science (MSc, Thesis)")?.id).toBe("computer-science-msc-thesis");
    expect(findProgram("software-engineering-beng")?.label).toBe("Software Engineering (BEng)");
  });

  test("accepts a bare name only when one program has it", () => {
    expect(findProgram("software engineering")?.label).toBe("Software Engineering (BEng)");
    expect(findProgram("Computer Science")).toBeNull();
  });

  test("rejects anything not in the bank", () => {
    expect(findProgram("Underwater Basket Weaving")).toBeNull();
    expect(findProgram("")).toBeNull();
  });
});

test("years only go up to 4", () => {
  expect(PROGRAM_YEARS).toEqual([1, 2, 3, 4]);
});
