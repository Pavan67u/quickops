"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Layers,
  Plus,
  Workflow,
  LoaderCircle,
  CircleCheck,
  X,
} from "lucide-react";
import type { Snapshot, AssignmentResult, Input } from "../lib/model";
import { Overview } from "./overview";
import { RequestQueue } from "./request-queue";
import { RequestDialog } from "./request-dialog";
import { reasons } from "./labels";

function Summary({ result }: { result: AssignmentResult }) {
  const missing = Object.values(result.unassigned).filter(
    (v) => v === "no_matching_skill",
  ).length;
  const left = result.unassignedIds.length;
  return (
    <div className="summary">
      <b>
        {result.newlyAssignedCount} newly assigned · {left} unassigned
      </b>
      <span>
        {missing} · {reasons.no_matching_skill}
      </span>
      <span>
        {left - missing} · {reasons.no_capacity}
      </span>
    </div>
  );
}

export default function Dashboard({ agents, requests }: Snapshot) {
  const router = useRouter();
  const modal = useRef<HTMLDialogElement>(null);

  const [busy, setBusy] = useState<"create" | "assign" | null>(null);
  const [refreshing, startTransition] = useTransition();
  const [notice, setNotice] = useState<string | AssignmentResult>("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const disabled = !!busy || refreshing;

  async function submit(data?: Input) {
    if (disabled) return;
    const report = data ? setFormError : setError;
    setError("");
    setFormError("");
    setNotice("");
    setBusy(data ? "create" : "assign");
    try {
      const res = await fetch(data ? "/api/requests" : "/api/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        report(
          res.status === 422
            ? "Check your request fields."
            : "Could not save changes. Please retry.",
        );
        return;
      }
      if (data) {
        const created: { id: string } = await res.json();
        modal.current?.close();
        setNotice(created.id + " created and awaiting assignment.");
      } else {
        const result: AssignmentResult = await res.json();
        setNotice(result);
      }
      startTransition(() => router.refresh());
    } catch {
      report("Connection lost. Refresh to check the queue.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center gap-2">
          <span className="logo">
            <Layers />
          </span>
          QuickOps
        </div>
      </header>
      <main className="wrap">
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1>Ops Queue</h1>
            <p>Manage requests and assign work across your team.</p>
          </div>
          <div className="actions flex gap-3">
            <button
              disabled={disabled}
              onClick={() => {
                setFormError("");
                setError("");

                modal.current?.showModal();
              }}
            >
              <Plus />
              New Request
            </button>
            <button
              className="primary"
              disabled={disabled}
              onClick={() => submit()}
            >
              {busy === "assign" ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Workflow />
              )}
              Run Assignment
            </button>
          </div>
        </section>
        {notice && (
          <aside role="status">
            <CircleCheck />
            {typeof notice === "string" ? notice : <Summary result={notice} />}
            <button aria-label="Dismiss" onClick={() => setNotice("")}>
              <X />
            </button>
          </aside>
        )}
        {error && <p role="alert">{error}</p>}

        <Overview agents={agents} requests={requests} />
        <RequestQueue key={requests.length} requests={requests} />
      </main>
      <RequestDialog
        modal={modal}
        disabled={disabled}
        saving={busy === "create"}
        error={formError}
        onCreate={submit}
      />
    </>
  );
}
