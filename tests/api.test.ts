import { valid } from "./fixture";
import { expect, test } from "vitest";
import { POST } from "../app/api/requests/route";
import { vi, afterAll } from "vitest";
import { queue } from "../lib/db";
import { GET as agents } from "../app/api/agents/route";
import { GET as requests } from "../app/api/requests/route";
import { POST as run } from "../app/api/assign/route";

test.each([
  ["{", 400],
  ["{}", 422],
] as const)("invalid API input %s", async (body, status) => {
  const res = await POST(
    new Request("http://localhost/api/requests", { method: "POST", body }),
  );
  expect(res.status).toBe(status);
  expect(await res.json()).toHaveProperty("error");
});

vi.stubEnv("QUEUE_DB", ":memory:");
afterAll(() => {
  queue().close();
  vi.unstubAllEnvs();
});

test("create, retrieve and assign through route handlers", async () => {
  const list = agents();
  expect(list.status).toBe(200);
  expect(await list.json()).toHaveLength(3);
  expect(run().status).toBe(200);
  const response = await POST(
    new Request("http://localhost/api/requests", {
      method: "POST",
      body: JSON.stringify({ ...valid, title: "  UI fix  ", skill: "ui" }),
    }),
  );
  expect(response.status).toBe(201);
  const item = await response.json();
  expect(item).toMatchObject({
    id: "R110",
    title: "UI fix",
    assignedAgentId: null,
    unassignedReason: null,
  });
  expect(Number.isFinite(Date.parse(item.createdAt))).toBe(true);
  expect(await run().json()).toMatchObject({
    newlyAssignedIds: [item.id],
    newlyAssignedCount: 1,
  });
  const rows = requests();
  expect(rows.status).toBe(200);
  expect((await rows.json()).at(-1)).toMatchObject({
    id: item.id,
    assignedAgent: { name: "Mira" },
  });
  expect((await agents().json()).at(-1)).toMatchObject({
    remainingCapacity: 0,
    usedCapacity: 3,
  });
  expect(await run().json()).toMatchObject({ newlyAssignedCount: 0 });
});
