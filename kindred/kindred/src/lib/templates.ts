import { prisma } from "./prisma";
import { TEMPLATE_KINDS } from "./constants";

export const DEFAULT_TEMPLATES: Record<string, { subject: string; body: string }> = {
  INITIAL: {
    subject: "{{connectionLabel}} | Quick question from {{senderFirst}}{{senderOrgSuffix}}",
    body:
      "Hi {{firstName}},\n\nI hope you're doing well. My name is {{senderName}}{{senderIntro}}. {{connectionSentence}}\n\n" +
      "Would you be open to a 15-20 minute coffee chat or call about your experience as {{role}} at {{firm}}? I'd really appreciate any insight you can share.\n\nThank you for your time.",
  },
  FOLLOWUP_1: {
    subject: "Re: {{originalSubject}}",
    body: "Hi {{firstName}},\n\nI wanted to follow up on my note from last week in case it got buried. I'd still love a quick 15-20 minute chat about your path at {{firm}}, whenever suits you.\n\nThanks again.",
  },
  FOLLOWUP_2: {
    subject: "Re: {{originalSubject}}",
    body: "Hi {{firstName}},\n\nJust bumping this once more. I know your inbox is busy, so even a few lines over email would help. Happy to work around your schedule.\n\nThank you.",
  },
  FOLLOWUP_3: {
    subject: "Re: {{originalSubject}}",
    body: "Hi {{firstName}},\n\nThis is my last note so I don't crowd your inbox. If a short conversation ever makes sense, I'd be glad to connect. Either way, thank you for your time.",
  },
  THANKS: {
    subject: "Thank you, {{firstName}}",
    body: "Hi {{firstName}},\n\nThank you for taking the time to speak with me. Your advice on {{firm}} and the path into {{role}} work was genuinely useful, and I'll act on it. I'll keep you posted on how things go.",
  },
  SIGNATURE: { subject: "", body: "Best,\n{{senderFirst}}" },
};

export function renderTemplate(tpl: string, vars: Record<string, string>) {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
}

/** Returns the user's template for a kind, falling back to the default. */
export async function getTemplate(userId: string, kind: string) {
  const row = await prisma.template.findUnique({ where: { userId_kind: { userId, kind } } });
  return row ? { subject: row.subject, body: row.body } : DEFAULT_TEMPLATES[kind];
}

export async function getAllTemplates(userId: string) {
  const rows = await prisma.template.findMany({ where: { userId } });
  const byKind = Object.fromEntries(rows.map((r) => [r.kind, r]));
  return TEMPLATE_KINDS.map((kind) => ({
    kind,
    subject: byKind[kind]?.subject ?? DEFAULT_TEMPLATES[kind].subject,
    body: byKind[kind]?.body ?? DEFAULT_TEMPLATES[kind].body,
    isDefault: !byKind[kind],
  }));
}
