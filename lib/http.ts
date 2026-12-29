import { queue } from "./db";
export function respond(
  action: (db: ReturnType<typeof queue>) => unknown,
  status = 200,
) {
  try {
    return Response.json(action(queue()), { status });
  } catch {
    return Response.json(
      { error: "Queue unavailable. Please try again." },
      { status: 500 },
    );
  }
}
