import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('antimentionspam')
    .setDescription('Enable or disable anti-mention spam protection')
    .addBooleanOption((o) =>
      o
        .setName('enable')
        .setDescription('Enable or disable anti-mention spam')
        .setRequired(true),
    )
    .addIntegerOption((o) =>
      o
        .setName('threshold')
        .setDescription('Number of mentions to trigger (default: 5)')
        .setMinValue(3)
        .setMaxValue(20),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const threshold = interaction.options.getInteger('threshold');

    const updateData: Record<string, unknown> = { antiMentionEnabled: enable };
    if (threshold !== null) updateData.antiMentionThreshold = threshold;

    await db.autoModConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData },
    });

    const finalThreshold = threshold ?? 5;

    const message = enable
      ? await tGuild(guildId, 'automod.antimention.enabled', { threshold: finalThreshold })
      : await tGuild(guildId, 'automod.antimention.disabled');

    await interaction.editReply({ embeds: [successEmbed(message)] });
  },
};

export default command;
