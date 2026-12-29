import { respond } from "../../../lib/http";
export function POST() {
  return respond((db) => db.run());
}
