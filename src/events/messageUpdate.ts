import { TextChannel, EmbedBuilder } from 'discord.js';
import type { BotEvent } from '../core/event';
import { db } from '../core/database';
import { COLORS } from '../utils/constants';
import { truncate } from '../utils/helpers';

const event: BotEvent<'messageUpdate'> = {
  name: 'messageUpdate',
  async execute(client, oldMessage, newMessage) {
    if (!newMessage.guild || newMessage.author?.bot) return;
    if (oldMessage.partial || newMessage.partial) return;
    if (oldMessage.content === newMessage.content) return;

    const logConfig = await db.logConfig.findUnique({
      where: { guildId: newMessage.guild.id },
    });
    if (!logConfig?.messageLogChannelId) return;

    const logChannel = newMessage.guild.channels.cache.get(logConfig.messageLogChannelId) as TextChannel | undefined;
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor(COLORS.warning)
      .setTitle('Message Edited')
      .addFields(
        { name: 'Before', value: truncate(oldMessage.content || '*empty*', 1024) },
        { name: 'After', value: truncate(newMessage.content || '*empty*', 1024) },
        { name: 'Author', value: `${newMessage.author} (${newMessage.author.tag})`, inline: true },
        { name: 'Channel', value: `${newMessage.channel}`, inline: true },
      )
      .setFooter({ text: `Message ID: ${newMessage.id}` })
      .setTimestamp();

    await logChannel.send({ embeds: [embed] }).catch(() => {});
  },
};

export default event;
