import { NextResponse } from "next/server";
import { endSession } from "@/lib/auth";

export async function POST(req: Request) {
  await endSession();
  const accept = req.headers.get("accept") ?? "";
  if (accept.includes("application/json")) return NextResponse.json({ ok: true });
  return NextResponse.redirect(new URL("/", req.url), 303);
}
