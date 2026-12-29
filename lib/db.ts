import Database from "better-sqlite3";
import seed from "../seed.json";
import { assign, capacities } from "./assign";
import type { Agent, Input, Ticket, Snapshot, AssignmentResult } from "./model";

export function openQueue(path: string) {
  const db = new Database(path);
  db.pragma("foreign_keys = ON");
  db.transaction(() => {
    if (db.pragma("user_version", { simple: true })) return;
    db.exec(`
 CREATE TABLE agents(id TEXT PRIMARY KEY,name TEXT NOT NULL,skills TEXT NOT NULL CHECK(json_type(skills)='array'),capacityPoints INTEGER NOT NULL CHECK(capacityPoints>=0)) STRICT;
 CREATE TABLE requests(
 id TEXT PRIMARY KEY,title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 3 AND 120),
 priority INTEGER NOT NULL CHECK(priority BETWEEN 1 AND 3),
 createdAt TEXT NOT NULL CHECK(datetime(createdAt) IS NOT NULL),
 skill TEXT NOT NULL CHECK(skill IN ('api','ui','data','security')),
 effortPoints INTEGER NOT NULL CHECK(effortPoints BETWEEN 1 AND 5),
 assignedAgentId TEXT REFERENCES agents(id),
 unassignedReason TEXT CHECK(unassignedReason IN ('no_capacity','no_matching_skill')),
 CHECK(assignedAgentId IS NULL OR unassignedReason IS NULL)
 ) STRICT;
 PRAGMA user_version=1;`);
    const agent = db.prepare(
      "INSERT INTO agents VALUES (@id,@name,@skills,@capacityPoints)",
    );
    for (const a of seed.agents)
      agent.run({ ...a, skills: JSON.stringify(a.skills) });
    for (const r of seed.requests) insert(r);
  }).immediate();

  function insert(
    r:
      | Omit<Ticket, "assignedAgentId" | "unassignedReason">
      | (typeof seed.requests)[number],
  ) {
    db.prepare(
      "INSERT INTO requests VALUES (@id,@title,@priority,@createdAt,@skill,@effortPoints,NULL,NULL)",
    ).run(r);
  }
  const snapshot = db.transaction((): Snapshot => {
    const agents = db
      .prepare<[], Omit<Agent, "skills"> & { skills: string }>(
        "SELECT * FROM agents ORDER BY id",
      )
      .all()
      .map((a) => ({ ...a, skills: JSON.parse(a.skills) as string[] }));
    const rows = db
      .prepare<[], Ticket>("SELECT * FROM requests ORDER BY id")
      .all();
    return {
      agents: capacities(agents, rows),
      requests: rows.map((r) => ({
        ...r,
        assignedAgent: agents.find((a) => a.id === r.assignedAgentId) ?? null,
      })),
    };
  });
  const create = db.transaction((data: Input) => {
    const { num } = db
      .prepare<[], { num: number }>(
        "SELECT MAX(CAST(substr(id,2) AS INTEGER))+1 AS num FROM requests",
      )
      .get()!;
    const request = {
      ...data,
      id: "R" + num,
      createdAt: new Date().toISOString(),
    };
    insert(request);
    return {
      ...request,
      assignedAgentId: null,
      assignedAgent: null,
      unassignedReason: null,
    };
  });
  const run = db.transaction((): AssignmentResult => {
    const { agents, requests } = snapshot();
    const { assignments, unassigned } = assign(agents, requests);
    const update = db.prepare(
      "UPDATE requests SET assignedAgentId=?,unassignedReason=? WHERE id=? AND assignedAgentId IS NULL",
    );
    for (const [id, agent] of Object.entries(assignments))
      update.run(agent, null, id);
    for (const r of requests)
      if (unassigned[r.id] && r.unassignedReason !== unassigned[r.id])
        update.run(null, unassigned[r.id], r.id);
    const newlyAssignedIds = Object.keys(assignments);
    return {
      newlyAssignedCount: newlyAssignedIds.length,
      newlyAssignedIds,
      unassignedIds: Object.keys(unassigned),
      unassigned,
    };
  });
  return {
    snapshot: () => snapshot(),
    create: (data: Input) => create.immediate(data),
    run: () => run.immediate(),
    close: () => db.close(),
  };
}
type Queue = ReturnType<typeof openQueue>;

let instance: Queue | undefined;
export function queue() {
  return (instance ??= openQueue(process.env.QUEUE_DB || "queue.sqlite"));
}
