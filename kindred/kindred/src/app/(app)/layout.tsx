import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AppNav from "@/components/AppNav";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/signin");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) redirect("/signin");
  if (user.deactivatedAt) redirect("/deactivated"); // pending deletion: only the restore page is reachable
  if (!user.onboarded) redirect("/onboarding"); // new users go straight to onboarding
  return (
    <div className="backdrop min-h-screen">
      <AppNav name={user.name ?? user.email} />
      <main className="page-enter mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
