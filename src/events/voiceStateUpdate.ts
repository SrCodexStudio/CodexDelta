import { TextChannel, EmbedBuilder, VoiceState } from 'discord.js';
import type { BotEvent } from '../core/event';
import { db } from '../core/database';
import { COLORS } from '../utils/constants';

const event: BotEvent<'voiceStateUpdate'> = {
  name: 'voiceStateUpdate',
  async execute(client, oldState, newState) {
    if (!newState.guild) return;
    if (newState.member?.user.bot) return;

    const logConfig = await db.logConfig.findUnique({
      where: { guildId: newState.guild.id },
    });
    if (!logConfig?.voiceLogChannelId) return;

    const logChannel = newState.guild.channels.cache.get(logConfig.voiceLogChannelId) as TextChannel | undefined;
    if (!logChannel) return;

    let title = '';
    let description = '';

    if (!oldState.channel && newState.channel) {
      title = 'Voice Join';
      description = `${newState.member} joined **${newState.channel.name}**`;
    } else if (oldState.channel && !newState.channel) {
      title = 'Voice Leave';
      description = `${newState.member} left **${oldState.channel.name}**`;
    } else if (oldState.channel && newState.channel && oldState.channel.id !== newState.channel.id) {
      title = 'Voice Move';
      description = `${newState.member} moved from **${oldState.channel.name}** to **${newState.channel.name}**`;
    } else {
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.info)
      .setTitle(title)
      .setDescription(description)
      .setTimestamp();

    await logChannel.send({ embeds: [embed] }).catch(() => {});
  },
};

export default event;
