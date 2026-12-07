import { firstName } from "./utils";

type U = { name?: string | null; displayName?: string | null; orgName?: string | null };
/** Name used in sign-offs: the Display Name from Settings, else the account name. */
export const senderName = (u: U) => (u.displayName?.trim() || u.name || "").trim();
export const senderFirst = (u: U) => firstName(senderName(u));
export const senderOrg = (u: U) => u.orgName?.trim() || "";
export const appUrl = () => (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
export const bookingUrl = (slug: string) => `${appUrl()}/book/${slug}`;
