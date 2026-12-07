import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUserId } from "@/lib/auth";
import { accountEmail, exchangeCode, isKind, isProvider, saveAccount } from "@/lib/connections";
import { appUrl } from "@/lib/sender";

export async function GET(req: Request, { params }: { params: { provider: string } }) {
  const back = (q: string) => { const r = NextResponse.redirect(`${appUrl()}/settings/account?${q}#outreach`); r.cookies.delete("kindred_oauth"); return r; };
  const userId = await getUserId();
  if (!userId) return NextResponse.redirect(`${appUrl()}/signin`);
  const sp = new URL(req.url).searchParams;
  if (sp.get("error")) return back("error=denied");

  const [nonce, provider, kind] = (cookies().get("kindred_oauth")?.value ?? "").split(":");
  if (!nonce || nonce !== sp.get("state") || provider !== params.provider || !isProvider(provider) || !isKind(kind)) return back("error=state_mismatch");
  const code = sp.get("code");
  if (!code) return back("error=no_code");
  try {
    const tokens = await exchangeCode(provider, code);
    await saveAccount(userId, provider, kind, tokens, await accountEmail(provider, tokens.access_token));
    return back(`connected=${provider}-${kind}`);
  } catch {
    return back("error=exchange_failed");
  }
}
