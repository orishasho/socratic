import { timingSafeEqual } from "node:crypto";

export const ACCESS_HEADER = "x-access-code";

/**
 * The demo is protected by one shared code from DEMO_ACCESS_CODE.
 * With no code configured (local development) every request is allowed.
 */
export function isAuthorized(request: Request, expected = process.env.DEMO_ACCESS_CODE): boolean {
  if (!expected) return true;
  const given = request.headers.get(ACCESS_HEADER) ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const unauthorized = () => Response.json({ error: "access_code_required" }, { status: 401 });
