import { queue } from "../lib/db";
import Dashboard from "./dashboard";
export const dynamic = "force-dynamic";
export default function Page() {
  let snapshot;
  try {
    snapshot = queue().snapshot();
  } catch {
    return <main role="alert">Queue unavailable. Refresh to retry.</main>;
  }
  return <Dashboard {...snapshot} />;
}
