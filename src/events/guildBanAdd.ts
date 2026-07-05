import { TextChannel, EmbedBuilder } from 'discord.js';
import type { BotEvent } from '../core/event';
import { db } from '../core/database';
import { COLORS, EMOJIS } from '../utils/constants';

const event: BotEvent<'guildBanAdd'> = {
  name: 'guildBanAdd',
  async execute(client, ban) {
    const logConfig = await db.logConfig.findUnique({
      where: { guildId: ban.guild.id },
    });
    if (!logConfig?.modLogChannelId) return;

    const logChannel = ban.guild.channels.cache.get(logConfig.modLogChannelId) as TextChannel | undefined;
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor(COLORS.error)
      .setTitle(`${EMOJIS.ban} Member Banned`)
      .setDescription(`**${ban.user.tag}** (${ban.user.id})`)
      .addFields({ name: 'Reason', value: ban.reason ?? 'No reason provided' })
      .setThumbnail(ban.user.displayAvatarURL())
      .setTimestamp();

    await logChannel.send({ embeds: [embed] }).catch(() => {});
  },
};

export default event;
