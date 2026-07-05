import { SlashCommandBuilder, PermissionFlagsBits, AttachmentBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('backup')
    .setDescription('Export server configuration as JSON')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.config,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply({ ephemeral: true });
    await ensureGuild(guildId);

    const guild = await db.guild.findUnique({
      where: { id: guildId },
      include: {
        automodConfig: true,
        welcomeConfig: true,
        logConfig: true,
        ticketConfig: true,
        starboardConfig: true,
        suggestConfig: true,
        levelConfig: true,
        economyConfig: true,
        rolePermissions: true,
        customResponses: true,
      },
    });

    if (!guild) {
      const msg = await tGuild(guildId, 'config.backup.no_data');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      guildId,
      settings: {
        language: guild.language,
        moderationEnabled: guild.moderationEnabled,
        automodEnabled: guild.automodEnabled,
        economyEnabled: guild.economyEnabled,
        levelingEnabled: guild.levelingEnabled,
        ticketsEnabled: guild.ticketsEnabled,
        welcomeEnabled: guild.welcomeEnabled,
        loggingEnabled: guild.loggingEnabled,
        suggestionsEnabled: guild.suggestionsEnabled,
        starboardEnabled: guild.starboardEnabled,
        giveawayEnabled: guild.giveawayEnabled,
      },
      automodConfig: guild.automodConfig,
      welcomeConfig: guild.welcomeConfig,
      logConfig: guild.logConfig,
      ticketConfig: guild.ticketConfig,
      starboardConfig: guild.starboardConfig,
      suggestConfig: guild.suggestConfig,
      levelConfig: guild.levelConfig,
      economyConfig: guild.economyConfig,
      rolePermissions: guild.rolePermissions,
      customResponses: guild.customResponses,
    };

    const json = JSON.stringify(backup, null, 2);

    // Discord message limit is ~2000 chars; code block overhead is ~12 chars
    if (json.length < 1900) {
      const msg = await tGuild(guildId, 'config.backup.success');
      await interaction.editReply({
        embeds: [successEmbed(msg)],
        content: `\`\`\`json\n${json}\n\`\`\``,
      });
    } else {
      const buffer = Buffer.from(json, 'utf-8');
      const attachment = new AttachmentBuilder(buffer, {
        name: `backup-${guildId}-${Date.now()}.json`,
      });
      const msg = await tGuild(guildId, 'config.backup.success_file');
      await interaction.editReply({
        embeds: [successEmbed(msg)],
        files: [attachment],
      });
    }
  },
};

export default command;
