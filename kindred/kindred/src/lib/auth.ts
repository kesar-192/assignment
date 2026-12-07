import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const providers: NextAuthOptions["providers"] = [
  Credentials({
    name: "Email and password",
    credentials: { email: { type: "email" }, password: { type: "password" } },
    async authorize(c) {
      if (!c?.email || !c.password) return null;
      const user = await prisma.user.findUnique({ where: { email: c.email.toLowerCase() } });
      if (!user?.passwordHash || !(await bcrypt.compare(c.password, user.passwordHash))) return null;
      return { id: user.id, email: user.email, name: user.name };
    },
  }),
];
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(Google({ clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }));
}

export const authOptions: NextAuthOptions = {
  providers,
  session: { strategy: "jwt" },
  pages: { signIn: "/signin" },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        await prisma.user.upsert({
          where: { email: user.email.toLowerCase() },
          update: { provider: "google" },
          create: { email: user.email.toLowerCase(), name: user.name ?? null, provider: "google" },
        });
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        const u = await prisma.user.findUnique({ where: { email: user.email.toLowerCase() } });
        if (u) token.id = u.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.id) session.user.id = token.id;
      return session;
    },
  },
};

/**
 * Signed-in user id, or null. Deactivated accounts (pending deletion) are treated as signed out
 * everywhere except the restore flow, which passes { allowDeactivated: true }.
 */
export async function getUserId(opts: { allowDeactivated?: boolean } = {}) {
  const s = await getServerSession(authOptions);
  const id = s?.user?.id;
  if (!id) return null;
  const u = await prisma.user.findUnique({ where: { id }, select: { deactivatedAt: true } });
  if (!u || (u.deactivatedAt && !opts.allowDeactivated)) return null;
  return id;
}
