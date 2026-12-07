import { prisma } from "./prisma";
import { decrypt, encrypt } from "./crypto";
import { appUrl } from "./sender";
import type { ConnectedAccount } from "@prisma/client";

export type Provider = "google" | "microsoft";
export type Kind = "EMAIL" | "CALENDAR";

const tenant = () => process.env.MICROSOFT_TENANT || "common";
const CFG = {
  google: { auth: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", id: () => process.env.GOOGLE_CLIENT_ID, secret: () => process.env.GOOGLE_CLIENT_SECRET },
  microsoft: {
    auth: () => `https://login.microsoftonline.com/${tenant()}/oauth2/v2.0/authorize`, token: () => `https://login.microsoftonline.com/${tenant()}/oauth2/v2.0/token`,
    id: () => process.env.MICROSOFT_CLIENT_ID, secret: () => process.env.MICROSOFT_CLIENT_SECRET,
  },
};
// Narrowest scopes that do the job: send-only mail, free/busy-only calendar.
const SCOPES: Record<Provider, Record<Kind, string>> = {
  google: { EMAIL: "openid email https://www.googleapis.com/auth/gmail.send", CALENDAR: "openid email https://www.googleapis.com/auth/calendar.freebusy" },
  microsoft: { EMAIL: "offline_access User.Read Mail.Send", CALENDAR: "offline_access User.Read Calendars.Read" },
};

export const isProvider = (p: string): p is Provider => p === "google" || p === "microsoft";
export const isKind = (k: string): k is Kind => k === "EMAIL" || k === "CALENDAR";
export const configured = (p: Provider) => !!CFG[p].id() && !!CFG[p].secret();
export const redirectUri = (p: Provider) => `${appUrl()}/api/connections/callback/${p}`;
const tokenUrl = (p: Provider) => (p === "google" ? CFG.google.token : CFG.microsoft.token());

export function authUrl(p: Provider, kind: Kind, state: string) {
  const q = new URLSearchParams({ client_id: CFG[p].id()!, redirect_uri: redirectUri(p), response_type: "code", scope: SCOPES[p][kind], state });
  if (p === "google") { q.set("access_type", "offline"); q.set("prompt", "consent"); } else q.set("prompt", "select_account");
  return `${p === "google" ? CFG.google.auth : CFG.microsoft.auth()}?${q}`;
}

async function tokenCall(p: Provider, params: Record<string, string>) {
  const res = await fetch(tokenUrl(p), {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CFG[p].id()!, client_secret: CFG[p].secret()!, ...params }),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  return (await res.json()) as { access_token: string; refresh_token?: string; expires_in?: number; scope?: string };
}

export const exchangeCode = (p: Provider, code: string) => tokenCall(p, { grant_type: "authorization_code", code, redirect_uri: redirectUri(p) });

export async function accountEmail(p: Provider, accessToken: string) {
  const url = p === "google" ? "https://openidconnect.googleapis.com/v1/userinfo" : "https://graph.microsoft.com/v1.0/me";
  const j = await (await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })).json();
  return (j.email || j.mail || j.userPrincipalName || "") as string;
}

export async function saveAccount(userId: string, p: Provider, kind: Kind, t: Awaited<ReturnType<typeof exchangeCode>>, email: string) {
  const data = {
    email, accessToken: encrypt(t.access_token), expiresAt: new Date(Date.now() + (t.expires_in ?? 3600) * 1000),
    scope: t.scope ?? SCOPES[p][kind], status: "ACTIVE", ...(t.refresh_token ? { refreshToken: encrypt(t.refresh_token) } : {}),
  };
  await prisma.connectedAccount.upsert({ where: { userId_kind_provider: { userId, kind, provider: p } }, create: { userId, kind, provider: p, ...data }, update: data });
}

/** Valid access token, refreshing if needed. Marks the account NEEDS_RECONNECT when refresh fails. */
export async function getAccessToken(a: ConnectedAccount): Promise<string> {
  if (a.expiresAt && a.expiresAt.getTime() > Date.now() + 60_000) return decrypt(a.accessToken);
  const bad = async () => { await prisma.connectedAccount.update({ where: { id: a.id }, data: { status: "NEEDS_RECONNECT" } }); throw new Error("Reconnect required"); };
  if (!a.refreshToken) return bad();
  try {
    const t = await tokenCall(a.provider as Provider, { grant_type: "refresh_token", refresh_token: decrypt(a.refreshToken) });
    await prisma.connectedAccount.update({
      where: { id: a.id },
      data: { accessToken: encrypt(t.access_token), expiresAt: new Date(Date.now() + (t.expires_in ?? 3600) * 1000), ...(t.refresh_token ? { refreshToken: encrypt(t.refresh_token) } : {}) },
    });
    return t.access_token;
  } catch { return bad(); }
}

/** Best-effort token revocation when a user disconnects or deletes their account. */
export async function revoke(a: ConnectedAccount) {
  try {
    if (a.provider === "google") await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(decrypt(a.refreshToken ?? a.accessToken))}`, { method: "POST" });
  } catch { /* ignore */ }
}
