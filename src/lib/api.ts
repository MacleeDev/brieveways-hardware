import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type output } from "zod";
import { clientIp, rateLimit } from "./rate-limit";
import { getAdmin, getCurrentUser, type SessionUser } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export function json(data: unknown, init?: number | ResponseInit) {
  return NextResponse.json(data, typeof init === "number" ? { status: init } : init);
}

export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<output<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
  return schema.parse(raw);
}

export function limit(req: Request, name: string, max: number, windowMs: number) {
  const r = rateLimit(`${name}:${clientIp(req)}`, max, windowMs);
  if (!r.ok) throw new HttpError(429, `Too many requests. Please try again in ${r.retryAfter}s.`);
}

export async function requireUser(): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) throw new HttpError(401, "Please sign in to continue.");
  return u;
}

export async function requireAdmin(): Promise<SessionUser> {
  const a = await getAdmin();
  if (!a) throw new HttpError(403, "Administrator access required.");
  return a;
}

/** Wraps a route handler with consistent error handling. */
export function handler<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) {
        return json({ error: err.message, details: err.details }, err.status);
      }
      if (err instanceof ZodError) {
        const first = err.issues[0];
        return json(
          { error: first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input", issues: err.issues },
          400,
        );
      }
      console.error("[api] unhandled error", err);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}
