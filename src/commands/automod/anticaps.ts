import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('anticaps')
    .setDescription('Enable or disable anti-caps protection')
    .addBooleanOption((o) =>
      o.setName('enable').setDescription('Enable or disable anti-caps').setRequired(true),
    )
    .addIntegerOption((o) =>
      o
        .setName('threshold')
        .setDescription('Percentage of caps to trigger (default: 70)')
        .setMinValue(50)
        .setMaxValue(100),
    )
    .addIntegerOption((o) =>
      o
        .setName('min-length')
        .setDescription('Minimum message length to check (default: 10)')
        .setMinValue(5)
        .setMaxValue(50),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const enable = interaction.options.getBoolean('enable', true);
    const threshold = interaction.options.getInteger('threshold');
    const minLength = interaction.options.getInteger('min-length');

    const updateData: Record<string, unknown> = { antiCapsEnabled: enable };
    if (threshold !== null) updateData.antiCapsThreshold = threshold;
    if (minLength !== null) updateData.antiCapsMinLength = minLength;

    await db.autoModConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData },
    });

    const finalThreshold = threshold ?? 70;

    const message = enable
      ? await tGuild(guildId, 'automod.anticaps.enabled', { threshold: finalThreshold })
      : await tGuild(guildId, 'automod.anticaps.disabled');

    await interaction.editReply({ embeds: [successEmbed(message)] });
  },
};

export default command;
