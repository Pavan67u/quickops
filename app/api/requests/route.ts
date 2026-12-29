import { respond } from "../../../lib/http";
import { input } from "../../../lib/model";
export function GET() {
  return respond((db) => db.snapshot().requests);
}
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Malformed JSON" }, { status: 400 });
  }
  const result = input.safeParse(body);
  if (!result.success)
    return Response.json(
      { error: "Invalid request", fields: result.error.flatten().fieldErrors },
      { status: 422 },
    );
  return respond((db) => db.create(result.data), 201);
}
