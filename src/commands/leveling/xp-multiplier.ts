import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-multiplier')
    .setDescription('Set the XP multiplier for the server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addNumberOption((o) =>
      o
        .setName('value')
        .setDescription('The XP multiplier value (0.1 - 10.0)')
        .setRequired(true)
        .setMinValue(0.1)
        .setMaxValue(10.0),
    ),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const value = interaction.options.getNumber('value', true);

    await client.db.levelConfig.upsert({
      where: { guildId },
      create: { guildId, xpMultiplier: value },
      update: { xpMultiplier: value },
    });

    const msg = await tGuild(guildId, 'leveling.config.multiplier', {
      multiplier: value.toString(),
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
