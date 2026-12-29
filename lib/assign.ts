import type { Agent, Ticket } from "./model";
export function capacities(agents: Agent[], requests: Ticket[]) {
  const used = new Map<string, number>();
  for (const { assignedAgentId: id, effortPoints } of requests) {
    if (id) used.set(id, (used.get(id) ?? 0) + effortPoints);
  }
  return agents.map((agent) => {
    const usedCapacity = used.get(agent.id) ?? 0;
    return {
      ...agent,
      usedCapacity,
      remainingCapacity: agent.capacityPoints - usedCapacity,
    };
  });
}

function byId(a: { id: string }, b: { id: string }) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function assign(agents: Agent[], requests: Ticket[]) {
  const pool = capacities(agents, requests);
  const pending = requests
    .filter((r) => !r.assignedAgentId)
    .sort(
      (a, b) =>
        a.priority - b.priority ||
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        byId(a, b),
    );
  const assignments: Record<string, string> = {};
  const unassigned: Record<
    string,
    NonNullable<Ticket["unassignedReason"]>
  > = {};
  for (const r of pending) {
    let winner: (typeof pool)[number] | undefined;
    let matched = false;
    for (const agent of pool) {
      if (!agent.skills.includes(r.skill)) continue;
      matched = true;
      if (agent.remainingCapacity < r.effortPoints) continue;
      // Every candidate pays the same effort, so comparing before debit is equivalent.
      if (
        !winner ||
        agent.remainingCapacity > winner.remainingCapacity ||
        (agent.remainingCapacity === winner.remainingCapacity &&
          byId(agent, winner) < 0)
      )
        winner = agent;
    }
    if (winner) {
      winner.remainingCapacity -= r.effortPoints;
      assignments[r.id] = winner.id;
    } else unassigned[r.id] = matched ? "no_capacity" : "no_matching_skill";
  }
  return { assignments, unassigned };
}
