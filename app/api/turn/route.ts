import { isAuthorized, unauthorized } from "@/lib/agent/access";
import { anthropicModel } from "@/lib/agent/anthropicModel";
import { turnRequestSchema } from "@/lib/agent/protocol";
import type { SessionState } from "@/lib/agent/session";
import { takeTurn } from "@/lib/agent/turn";

export async function POST(request: Request) {
  if (!isAuthorized(request)) return unauthorized();
  const parsed = turnRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const state = parsed.data.state as unknown as SessionState;
  if (state.outcome !== "in_progress") return Response.json({ error: "problem_finished" }, { status: 409 });
  try {
    const { reply, replyKind, state: next, events } = await takeTurn(state, parsed.data.input, { model: anthropicModel() });
    // rejectedDrafts and replyContext stay on the server: drafts may contain the Solution.
    return Response.json({ reply, replyKind, state: next, events });
  } catch (error) {
    console.error("turn failed", error);
    return Response.json({ error: "tutor_unavailable" }, { status: 502 });
  }
}
