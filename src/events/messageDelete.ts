import { Collection, Message, TextChannel, EmbedBuilder } from 'discord.js';
import type { BotEvent } from '../core/event';
import { db } from '../core/database';
import { COLORS } from '../utils/constants';

const snipeCache = new Collection<string, { content: string; author: string; authorAvatar: string; timestamp: number }>();

export function getSnipe(channelId: string) {
  return snipeCache.get(channelId);
}

const event: BotEvent<'messageDelete'> = {
  name: 'messageDelete',
  async execute(client, message) {
    if (!message.guild || message.partial || message.author?.bot) return;

    if (message.content) {
      snipeCache.set(message.channel.id, {
        content: message.content,
        author: message.author.tag,
        authorAvatar: message.author.displayAvatarURL(),
        timestamp: Date.now(),
      });

      setTimeout(() => snipeCache.delete(message.channel.id), 300_000);
    }

    const logConfig = await db.logConfig.findUnique({
      where: { guildId: message.guild.id },
    });
    if (!logConfig?.messageLogChannelId) return;

    const logChannel = message.guild.channels.cache.get(logConfig.messageLogChannelId) as TextChannel | undefined;
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor(COLORS.error)
      .setTitle('Message Deleted')
      .setDescription(message.content?.slice(0, 1024) || '*No text content*')
      .addFields(
        { name: 'Author', value: `${message.author} (${message.author.tag})`, inline: true },
        { name: 'Channel', value: `${message.channel}`, inline: true },
      )
      .setFooter({ text: `Message ID: ${message.id}` })
      .setTimestamp();

    await logChannel.send({ embeds: [embed] }).catch(() => {});
  },
};

export default event;
