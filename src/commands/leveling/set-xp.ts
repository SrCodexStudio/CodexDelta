import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureMember } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { levelFromTotalXp } from '../../modules/leveling/calculator';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('set-xp')
    .setDescription('Set a user\'s XP amount')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user to set the XP for')
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('The XP amount to set')
        .setRequired(true)
        .setMinValue(0),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const target = interaction.options.getUser('user', true);
    const amount = interaction.options.getInteger('amount', true);

    await ensureMember(guildId, target.id);

    const level = levelFromTotalXp(amount);

    await client.db.guildMember.update({
      where: { guildId_userId: { guildId, userId: target.id } },
      data: { xp: amount, level },
    });

    const msg = await tGuild(guildId, 'leveling.set_xp.success', {
      user: target.toString(),
      xp: formatNumber(amount),
    });

    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
