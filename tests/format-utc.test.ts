import { expect, test } from "vitest";
import { formatUtc } from "../lib/format-utc";

test.each([
  ["2026-11-10T09:00:00Z", "Nov 10, 09:00"],
  ["2026-01-01T00:03:01.123Z", "Jan 1, 00:03"],
  ["2026-01-01T01:10:00+05:30", "Dec 31, 19:40"],
])("queue displays fixed UTC text for %s", (timestamp, expected) => {
  expect(formatUtc(timestamp)).toBe(expected);
});
