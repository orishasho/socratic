import { isAuthorized, unauthorized } from "@/lib/agent/access";
import { startSession } from "@/lib/agent/turn";
import { sessionRequestSchema } from "@/lib/agent/protocol";
import { problemFromId } from "@/lib/domain/generator";

export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  const parsed = sessionRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const problem = problemFromId(parsed.data.problemId);
  if (!problem) return Response.json({ error: "unknown_problem" }, { status: 404 });
  return Response.json({ state: startSession(problem) });
}
