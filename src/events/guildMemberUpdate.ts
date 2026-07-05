import { TextChannel, EmbedBuilder, GuildMember } from 'discord.js';
import type { BotEvent } from '../core/event';
import { db } from '../core/database';
import { COLORS } from '../utils/constants';

const event: BotEvent<'guildMemberUpdate'> = {
  name: 'guildMemberUpdate',
  async execute(client, oldMember, newMember) {
    if (oldMember.partial) return;

    const logConfig = await db.logConfig.findUnique({
      where: { guildId: newMember.guild.id },
    });
    if (!logConfig?.memberLogChannelId) return;

    const logChannel = newMember.guild.channels.cache.get(logConfig.memberLogChannelId) as TextChannel | undefined;
    if (!logChannel) return;

    if (oldMember.nickname !== newMember.nickname) {
      const embed = new EmbedBuilder()
        .setColor(COLORS.info)
        .setTitle('Nickname Changed')
        .setDescription(`${newMember} changed their nickname`)
        .addFields(
          { name: 'Before', value: oldMember.nickname ?? '*None*', inline: true },
          { name: 'After', value: newMember.nickname ?? '*None*', inline: true },
        )
        .setThumbnail(newMember.user.displayAvatarURL())
        .setTimestamp();

      await logChannel.send({ embeds: [embed] }).catch(() => {});
    }

    const addedRoles = newMember.roles.cache.filter((r) => !oldMember.roles.cache.has(r.id));
    const removedRoles = oldMember.roles.cache.filter((r) => !newMember.roles.cache.has(r.id));

    if (addedRoles.size > 0 || removedRoles.size > 0) {
      const embed = new EmbedBuilder()
        .setColor(COLORS.info)
        .setTitle('Roles Updated')
        .setDescription(`${newMember}`)
        .setThumbnail(newMember.user.displayAvatarURL())
        .setTimestamp();

      if (addedRoles.size > 0) {
        embed.addFields({ name: 'Added', value: addedRoles.map((r) => `${r}`).join(', ') });
      }
      if (removedRoles.size > 0) {
        embed.addFields({ name: 'Removed', value: removedRoles.map((r) => `${r}`).join(', ') });
      }

      await logChannel.send({ embeds: [embed] }).catch(() => {});
    }

    if (!oldMember.premiumSince && newMember.premiumSince) {
      const welcomeConfig = await db.welcomeConfig.findUnique({
        where: { guildId: newMember.guild.id },
      });
      if (welcomeConfig?.boostEnabled && welcomeConfig.boostChannelId) {
        const boostChannel = newMember.guild.channels.cache.get(welcomeConfig.boostChannelId) as TextChannel | undefined;
        if (boostChannel) {
          const message = welcomeConfig.boostMessage
            .replace(/\{user\}/g, newMember.toString())
            .replace(/\{server\}/g, newMember.guild.name);

          const embed = new EmbedBuilder()
            .setColor('#f47fff')
            .setDescription(`💎 ${message}`)
            .setThumbnail(newMember.user.displayAvatarURL({ size: 256 }))
            .setTimestamp();

          await boostChannel.send({ embeds: [embed] }).catch(() => {});
        }
      }
    }
  },
};

export default event;
