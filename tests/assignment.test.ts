import { valid } from "./fixture";
import { expect, test } from "vitest";
import { assign } from "../lib/assign";
import { type Ticket } from "../lib/model";

const one = { id: "A1", name: "Anika", capacityPoints: 1, skills: ["api"] };
const two = { ...one, id: "A2" };
function ticket(id: string, changes: Partial<Ticket> = {}): Ticket {
  return {
    ...valid,
    id,
    assignedAgentId: null,
    unassignedReason: null,
    createdAt: "2026-01-01T00:00:00Z",
    ...changes,
  };
}
test("priority before time", () => {
  expect(
    assign(
      [one],
      [ticket("a", { priority: 2 }), ticket("b", { createdAt: "2027-01-01" })],
    ).assignments,
  ).toEqual({ b: "A1" });
});
test("earlier instant before ID", () => {
  expect(
    assign(
      [one],
      [ticket("a"), ticket("b", { createdAt: "2026-01-01T01:00:00+02:00" })],
    ).assignments,
  ).toEqual({ b: "A1" });
});
test("request and agent ID ties, exact fit and immediate consumption", () => {
  expect(
    assign(
      [two, one],
      ["c", "b", "a"].map((id) => ticket(id)),
    ),
  ).toEqual({
    assignments: { a: "A1", b: "A2" },
    unassigned: { c: "no_capacity" },
  });
});
test("greatest free capacity wins", () => {
  expect(
    assign([one, { ...two, capacityPoints: 2 }], [ticket("a")]).assignments,
  ).toEqual({ a: "A2" });
});
test("existing assignment consumes capacity without moving", () => {
  const rows = [ticket("a"), ticket("b", { assignedAgentId: "A1" })];
  expect(assign([one], rows)).toEqual({
    assignments: {},
    unassigned: { a: "no_capacity" },
  });
  expect(rows[1].assignedAgentId).toBe("A1");
});
test("skill mismatch differs from insufficient capacity", () => {
  expect(
    assign(
      [one],
      [ticket("a", { skill: "ui" }), ticket("b", { effortPoints: 2 })],
    ).unassigned,
  ).toEqual({ a: "no_matching_skill", b: "no_capacity" });
});
test("empty queue", () =>
  expect(assign([one], [])).toEqual({ assignments: {}, unassigned: {} }));
test("no agents", () =>
  expect(assign([], [ticket("a")]).unassigned.a).toBe("no_matching_skill"));
