import { valid } from "./fixture";
import { expect, test } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openQueue } from "../lib/db";
import seed from "../seed.json";
import Database from "better-sqlite3";
import { fork } from "node:child_process";
import { once } from "node:events";

test("seed, rerun, reopen and allocate new work", () => {
  const dir = mkdtempSync(join(tmpdir(), "quickops-"));
  const path = join(dir, "test.sqlite");
  let db = openQueue(path);
  try {
    const initial = db.snapshot();
    expect(initial.requests.map((r) => r.id)).toEqual(
      seed.requests.map((r) => r.id),
    );
    expect(
      initial.requests.every((r) => !r.assignedAgentId && !r.unassignedReason),
    ).toBe(true);
    expect(db.run()).toEqual({
      newlyAssignedCount: 6,
      newlyAssignedIds: ["R101", "R103", "R102", "R107", "R104", "R109"],
      unassignedIds: ["R105", "R106", "R108"],
      unassigned: {
        R105: "no_matching_skill",
        R106: "no_capacity",
        R108: "no_capacity",
      },
    });
    const first = db.snapshot();
    expect(first.requests.map((r) => r.assignedAgentId)).toEqual([
      "A2",
      "A1",
      "A3",
      "A2",
      null,
      null,
      "A1",
      null,
      "A2",
    ]);
    expect(first.agents.map((a) => a.remainingCapacity)).toEqual([0, 0, 1]);
    expect(db.run().newlyAssignedCount).toBe(0);
    expect(db.snapshot()).toEqual(first);
    const created = db.create({ ...valid, skill: "data" });
    db.close();
    db = openQueue(path);
    expect(db.snapshot()).toEqual({
      ...first,
      requests: [...first.requests, created],
    });
    expect(db.run().newlyAssignedIds).toEqual([created.id]);
    expect(db.snapshot().requests.at(-1)?.assignedAgentId).toBe("A3");
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});

test("a failed reason update rolls back earlier assignments", () => {
  const dir = mkdtempSync(join(tmpdir(), "rollback-"));
  const path = join(dir, "test.sqlite");
  const db = openQueue(path);
  const control = new Database(path);
  try {
    const before = db.snapshot();
    control.exec(
      "CREATE TRIGGER fail BEFORE UPDATE ON requests WHEN NEW.id='R108' BEGIN SELECT RAISE(ABORT,'forced failure'); END",
    );
    expect(() => db.run()).toThrow("forced failure");
    expect(db.snapshot()).toEqual(before);
    control.exec("DROP TRIGGER fail");
    expect(db.run().newlyAssignedCount).toBe(6);
  } finally {
    control.close();
    db.close();
    rmSync(dir, { recursive: true });
  }
});

test("independent processes competing for the same work assign only once", async () => {
  const dir = mkdtempSync(join(tmpdir(), "concurrent-"));
  const path = join(dir, "test.sqlite");
  const db = openQueue(path);
  const workers = Array.from({ length: 4 }, () =>
    fork("tests/runner.ts", [path], { execArgv: ["--import", "tsx"] }),
  );
  try {
    await Promise.all(workers.map((worker) => once(worker, "message")));
    const results = workers.map((worker) => once(worker, "message"));
    workers.forEach((worker) => worker.send("run"));
    expect((await Promise.all(results)).map(([count]) => count).sort()).toEqual(
      [0, 0, 0, 6],
    );
    expect(db.snapshot().agents.map((a) => a.remainingCapacity)).toEqual([
      0, 0, 1,
    ]);
  } finally {
    workers.forEach((worker) => worker.kill());
    db.close();
    rmSync(dir, { recursive: true });
  }
}, 15000);
