/**
 * SAFE TEST MODE. Founders are never emailed during the assignment.
 *   SEND_MODE=test (default): every email is delivered to the user's own test address instead.
 *   SEND_MODE=live          : emails go to the real address, EXCEPT seeded sample founders, which are always redirected.
 * Redirected copies are labelled, so the user sees exactly who the email was written for.
 */
export const sendMode = () => (process.env.SEND_MODE === "live" ? "live" : "test");

interface U { email: string; testEmail?: string | null }
interface P { name: string; isSample: boolean }

export function resolveRecipient(user: U, person: P, intendedTo: string, subject: string, text: string) {
  const testTo = (user.testEmail || user.email).trim();
  const reason = sendMode() === "test" ? "Safe test mode is on" : person.isSample ? "This is a sample founder" : "";
  if (!reason && intendedTo) return { to: intendedTo, subject, text, redirected: false, reason: "" };
  if (!reason) return { to: "", subject, text, redirected: false, reason: "No email address for this contact yet. Find one on the Startups page." };
  return {
    to: testTo, redirected: true, reason,
    subject: `[TEST for ${person.name}] ${subject}`,
    text: `--- SAFE TEST COPY (${reason}) ---\nThis was NOT sent to ${person.name}${intendedTo ? ` <${intendedTo}>` : ""}. It was delivered only to you.\n-----------------------------------\n\n${text}`,
  };
}
