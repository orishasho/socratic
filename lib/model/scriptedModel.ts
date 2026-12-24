import type { ModelPort, ModelRequest, TutorRole } from "./modelPort";

type Responder<Role extends string> = (request: ModelRequest<Role>) => string;

/**
 * A fake model for tests. Each role gets a responder; by default the tutor
 * echoes a fixed Hebrew line and the classifiers answer conservatively.
 * A client's own roles are named in `ExtraRole` and have no default.
 */
export function scriptedModel<ExtraRole extends string = never>(
  // NoInfer: a role that isn't the Tutor's must be named explicitly, so a typo is a type error.
  responders: Partial<Record<TutorRole | NoInfer<ExtraRole>, Responder<TutorRole | ExtraRole> | string[]>> = {},
) {
  type Role = TutorRole | ExtraRole;
  const calls: ModelRequest<Role>[] = [];
  const queues = new Map<string, string[]>();
  const defaults: Partial<Record<string, Responder<Role>>> = {
    tutor: () => "בואו נחשוב על זה יחד.",
    classifier: () => "question",
    leakCheck: () => "NO",
    verdictCheck: () => "NO",
  } satisfies Record<TutorRole, Responder<Role>>;
  const script: Partial<Record<string, Responder<Role> | string[]>> = responders;
  const model: ModelPort<Role> & { calls: ModelRequest<Role>[] } = {
    calls,
    async generate(request) {
      calls.push(request);
      const r = script[request.role] ?? defaults[request.role];
      if (!r) throw new Error(`No scripted reply for the ${request.role} role`);
      if (Array.isArray(r)) {
        const q = queues.get(request.role) ?? [...r];
        queues.set(request.role, q);
        return q.length > 1 ? q.shift()! : q[0];
      }
      return r(request);
    },
  };
  return model;
}
