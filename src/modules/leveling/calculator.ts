import { Collection, Message, TextChannel, EmbedBuilder } from 'discord.js';
import { db, ensureMember } from '../../core/database';
import { COLORS, EMOJIS } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';
import type { CodexClient } from '../../core/client';

const xpCooldowns = new Collection<string, number>();

export function xpForLevel(level: number): number {
  return 5 * (level * level) + 50 * level + 100;
}

export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 0; i < level; i++) {
    total += xpForLevel(i);
  }
  return total;
}

export function levelFromTotalXp(totalXp: number): number {
  let level = 0;
  let remaining = totalXp;
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level++;
  }
  return level;
}

export async function processXp(message: Message, client: CodexClient): Promise<void> {
  if (!message.guild) return;

  const guildId = message.guild.id;
  const userId = message.author.id;

  const config = await db.levelConfig.findUnique({
    where: { guildId },
    include: { roleRewards: true },
  });
  if (!config) return;

  const ignoredChannels = parseJsonSafe<string[]>(config.ignoredChannels, []);
  const ignoredRoles = parseJsonSafe<string[]>(config.ignoredRoles, []);

  if (ignoredChannels.includes(message.channel.id)) return;
  if (ignoredRoles.some((r) => message.member!.roles.cache.has(r))) return;

  const cooldownKey = `${guildId}-${userId}`;
  const lastXpAt = xpCooldowns.get(cooldownKey);
  const now = Date.now();

  if (lastXpAt && now - lastXpAt < config.xpCooldown * 1_000) return;
  xpCooldowns.set(cooldownKey, now);

  const xpGain = Math.floor(
    (Math.random() * config.xpPerMessage + config.xpPerMessage / 2) * config.xpMultiplier,
  );

  const member = await ensureMember(guildId, userId);
  const oldLevel = member.level;
  const newXp = member.xp + xpGain;
  const newLevel = levelFromTotalXp(newXp);

  await db.guildMember.update({
    where: { id: member.id },
    data: { xp: newXp, level: newLevel, messages: { increment: 1 } },
  });

  if (newLevel > oldLevel) {
    const levelUpMessage = config.levelUpMessage
      .replace(/\{user\}/g, message.author.toString())
      .replace(/\{level\}/g, newLevel.toString());

    const embed = new EmbedBuilder()
      .setColor(COLORS.leveling)
      .setDescription(`${EMOJIS.leveling} ${levelUpMessage}`)
      .setThumbnail(message.author.displayAvatarURL({ size: 128 }));

    const targetChannelId = config.levelUpChannel ?? message.channel.id;
    const channel = message.guild.channels.cache.get(targetChannelId) as TextChannel | undefined;
    if (channel) {
      await channel.send({ embeds: [embed] }).catch(() => {});
    }

    for (const reward of config.roleRewards) {
      if (reward.level <= newLevel) {
        const role = message.guild.roles.cache.get(reward.roleId);
        if (role && !message.member!.roles.cache.has(role.id)) {
          await message.member!.roles.add(role).catch(() => {});
        }

        if (!config.stackRewards && reward.level < newLevel) {
          const prevRewards = config.roleRewards.filter(
            (r) => r.level < reward.level,
          );
          for (const prev of prevRewards) {
            await message.member!.roles.remove(prev.roleId).catch(() => {});
          }
        }
      }
    }
  }
}
