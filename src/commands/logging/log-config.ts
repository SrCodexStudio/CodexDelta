import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('log-config')
    .setDescription('View the current log configuration for this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const config = await db.logConfig.findUnique({ where: { guildId } });

    if (!config) {
      const msg = await tGuild(guildId, 'logging.config.no_config');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'logging.config.title');
    const embed = createEmbed(COLORS.log).setTitle(title);

    const fields: { name: string; value: string }[] = [
      { name: 'Moderation', value: config.modLogChannelId ? `<#${config.modLogChannelId}>` : 'Not set' },
      { name: 'Messages', value: config.messageLogChannelId ? `<#${config.messageLogChannelId}>` : 'Not set' },
      { name: 'Members', value: config.memberLogChannelId ? `<#${config.memberLogChannelId}>` : 'Not set' },
      { name: 'Server', value: config.serverLogChannelId ? `<#${config.serverLogChannelId}>` : 'Not set' },
      { name: 'Voice', value: config.voiceLogChannelId ? `<#${config.voiceLogChannelId}>` : 'Not set' },
    ];

    for (const field of fields) {
      embed.addFields(field);
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
