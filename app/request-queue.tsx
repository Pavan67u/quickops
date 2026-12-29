import { useState } from "react";
import { CircleAlert, CircleDashed, ListFilter, SearchX } from "lucide-react";
import type { Snapshot } from "../lib/model";
import { Skill, Avatar, priorities, reasons } from "./labels";
import { formatUtc } from "../lib/format-utc";
function QueueRow({ item: r }: { item: Snapshot["requests"][number] }) {
  return (
    <tr>
      <td className="font-mono">{r.id}</td>
      <td className="subject">{r.title}</td>
      <td>
        <span className={"badge p" + r.priority}>
          <i />P{r.priority} · {priorities[r.priority]}
        </span>
      </td>
      <td>
        <Skill name={r.skill} />
      </td>
      <td>
        {r.effortPoints} pt{r.effortPoints === 1 ? "" : "s"}
      </td>
      <td>
        <span className={r.unassignedReason ? "blocked" : "assignee"}>
          {r.assignedAgent ? (
            <>
              <Avatar agent={r.assignedAgent} />
              {r.assignedAgent.name}
            </>
          ) : r.unassignedReason ? (
            <>
              <CircleAlert className="text-amber-700" />
              Unassigned
            </>
          ) : (
            <>
              <CircleDashed />
              Pending
            </>
          )}
        </span>
      </td>
      <td className={r.unassignedReason ? "" : "max-[1001px]:hidden"}>
        {r.unassignedReason ? reasons[r.unassignedReason] : "—"}
      </td>
      <td>
        <time dateTime={r.createdAt}>{formatUtc(r.createdAt)}</time>
      </td>
    </tr>
  );
}

export function RequestQueue({ requests }: Pick<Snapshot, "requests">) {
  const [priority, setPriority] = useState(0);
  const [status, setStatus] = useState("All assignments");
  const filtered = requests.filter(
    (r) =>
      (!priority || priority === r.priority) &&
      (status === "All assignments" ||
        (status === "Assigned") === !!r.assignedAgentId),
  );
  function clear() {
    setPriority(0);
    setStatus("All assignments");
  }
  return (
    <section className="panel queue">
      <div className="toolbar flex flex-wrap items-center gap-3">
        <h2>
          Request queue{" "}
          <small>
            {filtered.length} of {requests.length}
          </small>
        </h2>
        <div className="filters flex items-center gap-2">
          <ListFilter />
          <select
            aria-label="Filter priority"
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
          >
            {priorities.map((p, i) => (
              <option value={i} key={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter assignment"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["All assignments", "Assigned", "Unassigned"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            onClick={clear}
            disabled={!priority && status === "All assignments"}
          >
            Clear filters
          </button>
        </div>
      </div>
      <table aria-label="Requests">
        <thead>
          <tr>
            {[
              "ID",
              "Request title",
              "Priority",
              "Skill",
              "Effort",
              "Assignment",
              "Reason",
              "Created (UTC)",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map((item) => (
            <QueueRow item={item} key={item.id} />
          ))}
        </tbody>
      </table>
      {!filtered.length && (
        <div role="status" className="grid justify-items-center gap-2 p-8">
          <SearchX />
          <b>No matching requests</b>
          <p>Try a different priority or assignment.</p>
          <button onClick={clear}>Show all requests</button>
        </div>
      )}
    </section>
  );
}
