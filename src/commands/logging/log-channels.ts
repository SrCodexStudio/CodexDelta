import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('log-channels')
    .setDescription('List all configured log channels')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const config = await db.logConfig.findUnique({ where: { guildId } });

    if (!config) {
      const msg = await tGuild(guildId, 'logging.config.no_config');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    const lines: string[] = [];

    if (config.modLogChannelId) lines.push(`**Moderation:** <#${config.modLogChannelId}>`);
    if (config.messageLogChannelId) lines.push(`**Messages:** <#${config.messageLogChannelId}>`);
    if (config.memberLogChannelId) lines.push(`**Members:** <#${config.memberLogChannelId}>`);
    if (config.serverLogChannelId) lines.push(`**Server:** <#${config.serverLogChannelId}>`);
    if (config.voiceLogChannelId) lines.push(`**Voice:** <#${config.voiceLogChannelId}>`);

    if (lines.length === 0) {
      const msg = await tGuild(guildId, 'logging.config.no_config');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    await interaction.editReply({ embeds: [infoEmbed(lines.join('\n'))] });
  },
};

export default command;
