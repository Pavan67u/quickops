import { openQueue } from "../lib/db";
const db = openQueue(process.argv[2]);
process.once("message", () => {
  const result = db.run();
  db.close();
  process.send!(result.newlyAssignedCount);
  process.disconnect();
});
process.send!("ready");
