import { respond } from "../../../lib/http";
export function GET() {
  return respond((db) => db.snapshot().agents);
}
