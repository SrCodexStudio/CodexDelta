import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('antispam')
    .setDescription('Enable or disable anti-spam protection')
    .addBooleanOption((o) =>
      o.setName('enable').setDescription('Enable or disable anti-spam').setRequired(true),
    )
    .addIntegerOption((o) =>
      o
        .setName('threshold')
        .setDescription('Number of messages to trigger (default: 5)')
        .setMinValue(2)
        .setMaxValue(20),
    )
    .addIntegerOption((o) =>
      o
        .setName('interval')
        .setDescription('Time window in seconds (default: 5)')
        .setMinValue(3)
        .setMaxValue(30),
    )
    .addStringOption((o) =>
      o
        .setName('action')
        .setDescription('Action to take when triggered')
        .addChoices(
          { name: 'Warn', value: 'warn' },
          { name: 'Mute', value: 'mute' },
          { name: 'Kick', value: 'kick' },
          { name: 'Ban', value: 'ban' },
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const threshold = interaction.options.getInteger('threshold');
    const interval = interaction.options.getInteger('interval');
    const action = interaction.options.getString('action');

    const updateData: Record<string, unknown> = { antiSpamEnabled: enable };
    if (threshold !== null) updateData.antiSpamThreshold = threshold;
    if (interval !== null) updateData.antiSpamInterval = interval;
    if (action !== null) updateData.antiSpamAction = action;

    await db.autoModConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData },
    });

    const finalThreshold = threshold ?? 5;
    const finalInterval = interval ?? 5;

    const message = enable
      ? await tGuild(guildId, 'automod.antispam.enabled', {
          threshold: finalThreshold,
          interval: finalInterval,
        })
      : await tGuild(guildId, 'automod.antispam.disabled');

    await interaction.editReply({ embeds: [successEmbed(message)] });
  },
};

export default command;
