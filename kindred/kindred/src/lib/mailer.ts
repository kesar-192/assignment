import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;
const live = () => !!process.env.SMTP_HOST;

function get() {
  if (transporter) return transporter;
  transporter = live()
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      })
    : nodemailer.createTransport({ jsonTransport: true }); // dev: no SMTP configured -> log only
  return transporter;
}

export async function sendMail(opts: { to: string; subject: string; text: string; fromName?: string; replyTo?: string }) {
  const from = process.env.SMTP_FROM || "Kindred <no-reply@example.com>";
  const info = await get().sendMail({
    from: opts.fromName ? `"${opts.fromName.replace(/"/g, "")}" <${from.match(/<(.+)>/)?.[1] ?? from}>` : from,
    to: opts.to, subject: opts.subject, text: opts.text, replyTo: opts.replyTo,
  });
  if (!live()) console.log(`[mail:dev] to=${opts.to} subject="${opts.subject}"\n${opts.text}\n`);
  const rejected = (info as { rejected?: unknown[] }).rejected;
  if (rejected && rejected.length) throw new Error(`Recipient rejected: ${rejected.join(", ")}`);
  return info;
}
