import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('antiraid')
    .setDescription('Enable or disable anti-raid protection')
    .addBooleanOption((o) =>
      o.setName('enable').setDescription('Enable or disable anti-raid').setRequired(true),
    )
    .addIntegerOption((o) =>
      o
        .setName('threshold')
        .setDescription('Number of joins to trigger (default: 10)')
        .setMinValue(3)
        .setMaxValue(50),
    )
    .addIntegerOption((o) =>
      o
        .setName('interval')
        .setDescription('Time window in seconds (default: 10)')
        .setMinValue(5)
        .setMaxValue(60),
    )
    .addStringOption((o) =>
      o
        .setName('action')
        .setDescription('Action to take when triggered')
        .addChoices(
          { name: 'Kick', value: 'kick' },
          { name: 'Ban', value: 'ban' },
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const threshold = interaction.options.getInteger('threshold');
    const interval = interaction.options.getInteger('interval');
    const action = interaction.options.getString('action');

    const updateData: Record<string, unknown> = { antiRaidEnabled: enable };
    if (threshold !== null) updateData.antiRaidThreshold = threshold;
    if (interval !== null) updateData.antiRaidInterval = interval;
    if (action !== null) updateData.antiRaidAction = action;

    await db.autoModConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData },
    });

    const finalThreshold = threshold ?? 10;
    const finalInterval = interval ?? 10;

    const message = enable
      ? await tGuild(guildId, 'automod.antiraid.enabled', {
          threshold: finalThreshold,
          interval: finalInterval,
        })
      : await tGuild(guildId, 'automod.antiraid.disabled');

    await interaction.editReply({ embeds: [successEmbed(message)] });
  },
};

export default command;
