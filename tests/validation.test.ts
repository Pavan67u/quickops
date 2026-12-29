import { valid } from "./fixture";
import { expect, test } from "vitest";
import { input } from "../lib/model";

test.each([
  {},
  null,
  [],
  ...["", "  ", "ab", "x".repeat(121), 12, null].map((title) => ({
    ...valid,
    title,
  })),
  ...["priority", "effortPoints", "skill", "title"].map((k) => ({
    ...valid,
    [k]: undefined,
  })),
  ...[0, 4, 1.5, "1", false].map((priority) => ({ ...valid, priority })),
  ...[0, 6, 2.5, "2", true].map((effortPoints) => ({ ...valid, effortPoints })),
  ...["other", "API", 1].map((skill) => ({ ...valid, skill })),
])("reject invalid payload %#", (data) =>
  expect(input.safeParse(data).success).toBe(false),
);
test("accept endpoints and trim", () => {
  expect(input.parse({ ...valid, title: " Fix " })).toEqual(valid);
  expect(
    input.parse({
      title: "x".repeat(120),
      skill: "security",
      priority: 3,
      effortPoints: 5,
    }).effortPoints,
  ).toBe(5);
});
test("title length counts Unicode code points like SQLite", () => {
  expect(input.safeParse({ ...valid, title: "😀a" }).success).toBe(false);
  expect(input.safeParse({ ...valid, title: "😀".repeat(120) }).success).toBe(
    true,
  );
});
