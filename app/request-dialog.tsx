import { useState, type RefObject } from "react";
import { input, skills, type Input } from "../lib/model";
import { priorities, skillNames } from "./labels";
export function RequestDialog({
  modal,
  disabled,
  saving,
  error,
  onCreate,
}: {
  modal: RefObject<HTMLDialogElement | null>;
  disabled: boolean;
  saving: boolean;
  error: string;
  onCreate: (data: Input) => void;
}) {
  const [invalid, setInvalid] = useState("");
  function submit(form: HTMLFormElement) {
    const values = Object.fromEntries(new FormData(form));
    const check = input.safeParse({
      ...values,
      priority: Number(values.priority),
      effortPoints: Number(values.effortPoints),
    });
    if (!check.success) {
      setInvalid(check.error.issues[0].message);
      form.querySelector("input")?.focus();
      return;
    }
    onCreate(check.data);
  }
  return (
    <dialog
      onClose={() => {
        setInvalid("");
        modal.current?.querySelector("form")?.reset();
      }}
      ref={modal}
      aria-labelledby="heading"
      onCancel={(e) => {
        if (saving) e.preventDefault();
      }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit(e.currentTarget);
        }}
      >
        <h2 id="heading">New Request</h2>
        <label>
          Request title
          <input
            name="title"
            required
            aria-invalid={!!invalid}
            aria-describedby="validation"
            onChange={() => setInvalid("")}
            placeholder="Describe the request"
          />
        </label>
        <span id="validation" role="alert">
          {invalid}
        </span>
        <label>
          Priority
          <select name="priority">
            {priorities.slice(1).map((p, i) => (
              <option key={p} value={i + 1}>
                P{i + 1} — {p}
              </option>
            ))}
          </select>
        </label>
        <label>
          Skill
          <select name="skill">
            {skills.map((s) => (
              <option key={s} value={s}>
                {skillNames[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Effort points
          <select name="effortPoints">
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              modal.current?.close();
            }}
          >
            Cancel
          </button>
          <button disabled={disabled} className="primary">
            {saving ? "Creating…" : "Create Request"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
