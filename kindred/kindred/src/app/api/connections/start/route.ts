import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getUserId } from "@/lib/auth";
import { authUrl, configured, isKind, isProvider } from "@/lib/connections";
import { appUrl } from "@/lib/sender";

/** GET /api/connections/start?provider=google|microsoft&kind=EMAIL|CALENDAR -> redirects to the provider's consent screen. */
export async function GET(req: Request) {
  const back = (q: string) => NextResponse.redirect(`${appUrl()}/settings/account?${q}#outreach`);
  if (!(await getUserId())) return NextResponse.redirect(`${appUrl()}/signin`);
  const sp = new URL(req.url).searchParams;
  const provider = sp.get("provider") ?? "", kind = sp.get("kind") ?? "";
  if (!isProvider(provider) || !isKind(kind)) return back("error=bad_request");
  if (!configured(provider)) return back("error=not_configured");

  const nonce = crypto.randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authUrl(provider, kind, nonce));
  res.cookies.set("kindred_oauth", `${nonce}:${provider}:${kind}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/" });
  return res;
}
