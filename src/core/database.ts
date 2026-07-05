import { PrismaClient } from '@prisma/client';

export const db = new PrismaClient();

export async function ensureGuild(guildId: string) {
  return db.guild.upsert({
    where: { id: guildId },
    create: { id: guildId },
    update: {},
  });
}

export async function ensureMember(guildId: string, userId: string) {
  await ensureGuild(guildId);
  return db.guildMember.upsert({
    where: { guildId_userId: { guildId, userId } },
    create: { guildId, userId },
    update: {},
  });
}

export async function getGuildLanguage(guildId: string): Promise<string> {
  const guild = await db.guild.findUnique({
    where: { id: guildId },
    select: { language: true },
  });
  return guild?.language ?? 'en';
}
