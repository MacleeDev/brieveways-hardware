import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "./lib/session-token";

// Provider-to-server endpoints authenticate by secret path / signature instead of browser origin.
const ORIGIN_EXEMPT = ["/api/payments/mpesa/callback/", "/api/payments/card/webhook"];
const PUBLIC_ACCOUNT = ["/account/login", "/account/register", "/account/forgot-password", "/account/reset-password"];

function securityHeaders(res: NextResponse) {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  return res;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // CSRF defence: state-changing API calls must come from our own origin.
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(req.method) && !ORIGIN_EXEMPT.some((p) => pathname.startsWith(p))) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }
  }

  const needsAdmin = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const needsUser = pathname.startsWith("/account") && !PUBLIC_ACCOUNT.some((p) => pathname.startsWith(p));

  if (needsAdmin || needsUser) {
    const claims = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
    if (!claims || (needsAdmin && claims.role !== "ADMIN")) {
      const login = new URL(needsAdmin ? "/admin/login" : "/account/login", req.url);
      login.searchParams.set("next", pathname + req.nextUrl.search);
      return NextResponse.redirect(login);
    }
    // Full verification (revocation, deactivation) happens again server-side in every admin/account page & API.
  }

  return securityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|uploads/|icon.svg|og.svg|favicon.ico).*)"],
};
