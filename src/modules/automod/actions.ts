import { Message, TextChannel } from 'discord.js';
import { db, ensureMember } from '../../core/database';
import { warnEmbed } from '../../core/embed';
import { logger } from '../../core/logger';
import type { CodexClient } from '../../core/client';

export async function executeAutoModAction(
  message: Message,
  client: CodexClient,
  action: string,
  reason: string,
): Promise<void> {
  if (!message.guild || !message.member) return;

  const fullReason = `[AutoMod] ${reason}`;

  switch (action) {
    case 'delete':
      break;

    case 'warn':
      await ensureMember(message.guild.id, message.author.id);
      await db.warning.create({
        data: {
          guildId: message.guild.id,
          userId: message.author.id,
          moderatorId: client.user!.id,
          reason: fullReason,
        },
      });
      await (message.channel as any).send({
        embeds: [warnEmbed(`${message.author}, ${reason} is not allowed here.`)],
      }).then((m: any) => setTimeout(() => m.delete().catch(() => {}), 5_000));
      break;

    case 'mute':
      await message.member.timeout(600_000, fullReason).catch(() => {});
      await db.modCase.create({
        data: {
          guildId: message.guild.id,
          userId: message.author.id,
          moderatorId: client.user!.id,
          action: 'timeout',
          reason: fullReason,
          duration: '10m',
        },
      });
      break;

    case 'kick':
      await message.member.kick(fullReason).catch(() => {});
      await db.modCase.create({
        data: {
          guildId: message.guild.id,
          userId: message.author.id,
          moderatorId: client.user!.id,
          action: 'kick',
          reason: fullReason,
        },
      });
      break;

    case 'ban':
      await message.member.ban({ reason: fullReason, deleteMessageSeconds: 86400 }).catch(() => {});
      await db.modCase.create({
        data: {
          guildId: message.guild.id,
          userId: message.author.id,
          moderatorId: client.user!.id,
          action: 'ban',
          reason: fullReason,
        },
      });
      break;
  }

  const config = await db.autoModConfig.findUnique({
    where: { guildId: message.guild.id },
    select: { logChannelId: true },
  });

  if (config?.logChannelId) {
    const logChannel = message.guild.channels.cache.get(config.logChannelId) as TextChannel | undefined;
    if (logChannel) {
      const { logEmbed } = await import('../../core/embed');
      const embed = logEmbed(
        `AutoMod: ${action.toUpperCase()}`,
        `**User:** ${message.author} (${message.author.tag})\n**Reason:** ${reason}\n**Channel:** ${message.channel}`,
      );
      await logChannel.send({ embeds: [embed] }).catch(() => {});
    }
  }
}
