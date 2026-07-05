import { EmbedBuilder, TextChannel } from 'discord.js';
import type { BotEvent } from '../core/event';
import { db, ensureGuild } from '../core/database';
import { logger } from '../core/logger';
import { COLORS, EMOJIS } from '../utils/constants';
import { parseJsonSafe } from '../utils/helpers';

const event: BotEvent<'guildMemberAdd'> = {
  name: 'guildMemberAdd',
  async execute(client, member) {
    await ensureGuild(member.guild.id);

    const config = await db.welcomeConfig.findUnique({
      where: { guildId: member.guild.id },
    });
    if (!config) return;

    if (config.autoRoleEnabled) {
      const roleIds = parseJsonSafe<string[]>(config.autoRoleIds, []);
      for (const roleId of roleIds) {
        await member.roles.add(roleId).catch(() => {});
      }
    }

    if (config.welcomeEnabled && config.welcomeChannelId) {
      const channel = member.guild.channels.cache.get(config.welcomeChannelId) as TextChannel | undefined;
      if (!channel) return;

      const message = config.welcomeMessage
        .replace(/\{user\}/g, member.toString())
        .replace(/\{username\}/g, member.user.username)
        .replace(/\{tag\}/g, member.user.tag)
        .replace(/\{server\}/g, member.guild.name)
        .replace(/\{count\}/g, member.guild.memberCount.toString());

      if (config.welcomeEmbedEnabled) {
        const embed = new EmbedBuilder()
          .setColor(config.welcomeEmbedColor as `#${string}`)
          .setDescription(message)
          .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
          .setFooter({ text: `Member #${member.guild.memberCount}` })
          .setTimestamp();

        if (config.welcomeEmbedImage) embed.setImage(config.welcomeEmbedImage);
        await channel.send({ embeds: [embed] }).catch(() => {});
      } else {
        await channel.send(message).catch(() => {});
      }
    }

    if (config.welcomeDmEnabled) {
      const dmMessage = config.welcomeDmMessage
        .replace(/\{user\}/g, member.toString())
        .replace(/\{server\}/g, member.guild.name);
      await member.send(dmMessage).catch(() => {});
    }

    const stickyMember = await db.guildMember.findUnique({
      where: { guildId_userId: { guildId: member.guild.id, userId: member.id } },
      include: { stickyRoles: true },
    });

    if (stickyMember) {
      for (const sticky of stickyMember.stickyRoles) {
        await member.roles.add(sticky.roleId).catch(() => {});
      }
    }
  },
};

export default event;
