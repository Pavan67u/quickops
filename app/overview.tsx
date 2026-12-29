import { Inbox, CircleCheck, Clock3, Gauge, Users } from "lucide-react";
import type { Snapshot } from "../lib/model";
import { Skill, Avatar } from "./labels";
export function Overview({ agents, requests }: Snapshot) {
  const assigned = requests.filter((r) => r.assignedAgentId).length;
  return (
    <>
      <section className="metrics panel grid grid-cols-2 md:grid-cols-4">
        {(
          [
            ["Total Requests", requests.length, Inbox],
            ["Assigned", assigned, CircleCheck],
            ["Unassigned", requests.length - assigned, Clock3],
            [
              "Available Capacity",
              agents.reduce((n, a) => n + a.remainingCapacity, 0),
              Gauge,
            ],
          ] as const
        ).map(([label, n, Icon], i) => (
          <div key={label}>
            <span className={"icon c" + i}>
              <Icon />
            </span>
            <div>
              {label}
              <strong>
                {n}
                {i === 3 && <small>{n === 1 ? " pt" : " pts"}</small>}
              </strong>
            </div>
          </div>
        ))}
      </section>
      <h2>
        <Users />
        Agent capacity
      </h2>
      <section className="grid gap-4 md:grid-cols-3">
        {agents.map((a) => (
          <article className="panel" key={a.id}>
            <div className="flex items-center gap-2">
              <Avatar agent={a} />
              <b>{a.name}</b>
              <small>{a.id}</small>
              <div className="ml-auto flex gap-1">
                {a.skills.map((s) => (
                  <Skill key={s} name={s} />
                ))}
              </div>
            </div>
            <div className="mt-3 flex justify-between">
              <span>
                <b>
                  {a.usedCapacity} / {a.capacityPoints}
                </b>{" "}
                pts used
              </span>
              <span>{a.remainingCapacity} left</span>
            </div>
            <progress
              aria-label={a.name + " capacity used"}
              value={a.usedCapacity}
              max={a.capacityPoints}
            />
          </article>
        ))}
      </section>
    </>
  );
}
