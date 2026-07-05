import { EmbedBuilder, TextChannel, GuildMember } from 'discord.js';
import type { BotEvent } from '../core/event';
import { db } from '../core/database';
import { COLORS } from '../utils/constants';

const event: BotEvent<'guildMemberRemove'> = {
  name: 'guildMemberRemove',
  async execute(client, member) {
    if (member.partial) return;
    const guildMember = member as GuildMember;

    const config = await db.welcomeConfig.findUnique({
      where: { guildId: guildMember.guild.id },
    });

    if (!config?.goodbyeEnabled || !config.goodbyeChannelId) return;

    const channel = guildMember.guild.channels.cache.get(config.goodbyeChannelId) as TextChannel | undefined;
    if (!channel) return;

    const message = config.goodbyeMessage
      .replace(/\{user\}/g, guildMember.user.username)
      .replace(/\{username\}/g, guildMember.user.username)
      .replace(/\{tag\}/g, guildMember.user.tag)
      .replace(/\{server\}/g, guildMember.guild.name)
      .replace(/\{count\}/g, guildMember.guild.memberCount.toString());

    if (config.goodbyeEmbedEnabled) {
      const embed = new EmbedBuilder()
        .setColor(COLORS.error)
        .setDescription(message)
        .setThumbnail(guildMember.user.displayAvatarURL({ size: 256 }))
        .setFooter({ text: `${guildMember.guild.memberCount} members remaining` })
        .setTimestamp();
      await channel.send({ embeds: [embed] }).catch(() => {});
    } else {
      await channel.send(message).catch(() => {});
    }
  },
};

export default event;
