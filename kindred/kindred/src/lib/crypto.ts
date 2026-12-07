import crypto from "node:crypto";

// AES-256-GCM for OAuth tokens at rest. Set TOKEN_ENCRYPTION_KEY in production (falls back to NEXTAUTH_SECRET).
const key = () => crypto.createHash("sha256").update(process.env.TOKEN_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || "dev-only-key").digest();

export function encrypt(plain: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString("base64")).join(".");
}

export function decrypt(blob: string) {
  const [iv, tag, ct] = blob.split(".").map((s) => Buffer.from(s, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString("utf8");
}
