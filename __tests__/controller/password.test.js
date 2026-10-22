import { expect, test } from "vitest";
import { checkPassword, passwordChecklist } from "@/controller/password";

test("accepts 8+ characters with an uppercase letter, a number and a special character", () => {
  expect(checkPassword("Kettle4!")).toBeNull();
  expect(checkPassword("Émile_2024")).toBeNull();
});

test("names every rule the password misses", () => {
  expect(checkPassword("")).toBe(
    "Password needs at least 8 characters, one uppercase letter, one number and one special character (e.g. ! @ # $)."
  );
  expect(checkPassword("kettle42!")).toBe("Password needs one uppercase letter.");
  expect(checkPassword("Kettle!!")).toBe("Password needs one number.");
});

test("a space isn't a special character", () => {
  expect(checkPassword("Kettle 42")).toBe("Password needs one special character (e.g. ! @ # $).");
});

test("caps the length at 128", () => {
  expect(checkPassword(`Aa1!${"x".repeat(125)}`)).toBe("Use at most 128 characters.");
});

test("reports which rules are met for the checklist", () => {
  expect(passwordChecklist("Kettle").map((rule) => [rule.id, rule.met])).toEqual([
    ["length", false],
    ["upper", true],
    ["number", false],
    ["special", false],
  ]);
});
