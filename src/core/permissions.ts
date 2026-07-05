import { GuildMember, PermissionFlagsBits, ChatInputCommandInteraction } from 'discord.js';
import { db } from './database';
import { config } from '../config';

export function isOwner(userId: string): boolean {
  return userId === config.ownerId;
}

export function hasPermission(member: GuildMember, permission: bigint): boolean {
  return member.permissions.has(permission);
}

export async function canUseCategory(
  guildId: string,
  member: GuildMember,
  category: string,
): Promise<boolean> {
  if (isOwner(member.id)) return true;
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  const allowedRoles = await db.rolePermission.findMany({
    where: { guildId, category },
    select: { roleId: true },
  });

  if (allowedRoles.length === 0) return true;

  return allowedRoles.some((r) => member.roles.cache.has(r.roleId));
}

export function requirePermission(
  interaction: ChatInputCommandInteraction,
  permission: bigint,
): boolean {
  const member = interaction.member as GuildMember | null;
  if (!member) return false;
  return hasPermission(member, permission);
}

export function isModerator(member: GuildMember): boolean {
  return (
    member.permissions.has(PermissionFlagsBits.ModerateMembers) ||
    member.permissions.has(PermissionFlagsBits.BanMembers) ||
    member.permissions.has(PermissionFlagsBits.KickMembers) ||
    member.permissions.has(PermissionFlagsBits.ManageMessages)
  );
}

export function isAdmin(member: GuildMember): boolean {
  return (
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild)
  );
}

export function canModerate(executor: GuildMember, target: GuildMember): boolean {
  if (executor.id === target.id) return false;
  if (target.id === executor.guild.ownerId) return false;
  if (target.user.bot && target.id === executor.client.user?.id) return false;
  return executor.roles.highest.position > target.roles.highest.position;
}
