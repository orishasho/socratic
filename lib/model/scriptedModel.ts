import type { ModelPort, ModelRequest } from "./modelPort";

type Responder = (request: ModelRequest) => string;

/**
 * A fake model for tests. Each role gets a responder; by default the tutor
 * echoes a fixed Hebrew line and the classifiers answer conservatively.
 */
export function scriptedModel(responders: Partial<Record<ModelRequest["role"], Responder | string[]>> = {}) {
  const calls: ModelRequest[] = [];
  const queues = new Map<string, string[]>();
  const defaults: Record<ModelRequest["role"], Responder> = {
    tutor: () => "בואו נחשוב על זה יחד.",
    classifier: () => "question",
    leakCheck: () => "NO",
    verdictCheck: () => "NO",
    simulatedStudent: () => '{"type":"message","text":"לא יודע"}',
    judge: () => "3",
  };
  const model: ModelPort & { calls: ModelRequest[] } = {
    calls,
    async generate(request) {
      calls.push(request);
      const r = responders[request.role];
      if (Array.isArray(r)) {
        const q = queues.get(request.role) ?? [...r];
        queues.set(request.role, q);
        return q.length > 1 ? q.shift()! : q[0];
      }
      return (r ?? defaults[request.role])(request);
    },
  };
  return model;
}
