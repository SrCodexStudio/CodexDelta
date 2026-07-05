import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureMember } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { totalXpForLevel } from '../../modules/leveling/calculator';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('set-level')
    .setDescription('Set a user\'s level')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user to set the level for')
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName('level')
        .setDescription('The level to set')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(500),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const target = interaction.options.getUser('user', true);
    const level = interaction.options.getInteger('level', true);

    await ensureMember(guildId, target.id);

    const xp = totalXpForLevel(level);

    await client.db.guildMember.update({
      where: { guildId_userId: { guildId, userId: target.id } },
      data: { level, xp },
    });

    const msg = await tGuild(guildId, 'leveling.set_level.success', {
      user: target.toString(),
      level: level.toString(),
    });

    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
