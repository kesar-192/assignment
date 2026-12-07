import { prisma } from "./prisma";

/** Profile facts used for ranking. Affinity-group facts count only while the user's opt-in toggle is ON. */
export async function rankFacts(userId: string) {
  const [u, facts] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { affinityEnabled: true } }),
    prisma.profileFact.findMany({ where: { userId } }),
  ]);
  return u?.affinityEnabled ? facts : facts.filter((f) => f.type !== "GROUP");
}
