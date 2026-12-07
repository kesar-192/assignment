import { prisma } from "./prisma";
import { sendMail } from "./mailer";
import { getAccessToken } from "./connections";
import { senderName } from "./sender";

/** Thrown when the connected mailbox must be re-authorised. Not a delivery failure: the draft is kept. */
export class AuthError extends Error {}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const subj = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);

interface SenderUser { id: string; email: string; name: string | null; displayName: string | null; sendVia: string }

/** Sends from the user's connected Gmail/Outlook when available, otherwise through the app SMTP. */
export async function sendAs(user: SenderUser, m: { to: string; subject: string; text: string }): Promise<{ via: string }> {
  const acct = user.sendVia === "smtp" ? null : await prisma.connectedAccount.findFirst({ where: { userId: user.id, kind: "EMAIL", status: "ACTIVE" } });
  if (!acct) {
    await sendMail({ ...m, fromName: senderName(user), replyTo: user.email });
    return { via: "smtp" };
  }
  let token: string;
  try { token = await getAccessToken(acct); } catch { throw new AuthError("Your connected mailbox needs to be reconnected in Settings > Account."); }

  if (acct.provider === "google") {
    const raw = [`To: ${m.to}`, `Subject: ${subj(m.subject)}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(m.text).replace(/(.{76})/g, "$1\r\n")].join("\r\n");
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ raw: Buffer.from(raw).toString("base64url") }),
    });
    if (res.status === 401) throw new AuthError("Gmail rejected the saved sign-in. Reconnect Gmail in Settings > Account.");
    if (!res.ok) throw new Error(`Gmail: ${(await res.text()).slice(0, 160)}`);
    return { via: "google" };
  }
  const res = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { subject: m.subject, body: { contentType: "Text", content: m.text }, toRecipients: [{ emailAddress: { address: m.to } }] }, saveToSentItems: true }),
  });
  if (res.status === 401) throw new AuthError("Outlook rejected the saved sign-in. Reconnect Outlook in Settings > Account.");
  if (!res.ok) throw new Error(`Outlook: ${(await res.text()).slice(0, 160)}`);
  return { via: "microsoft" };
}
