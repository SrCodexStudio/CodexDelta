import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, warnEmbed } from '../../core/embed';
import { ensureGuild, ensureMember } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { confirm } from '../../utils/confirmation';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-reset')
    .setDescription('Reset XP for a user or the entire server')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user to reset. If omitted, resets ALL users')
        .setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const target = interaction.options.getUser('user');

    if (target) {
      await ensureMember(guildId, target.id);

      await client.db.guildMember.update({
        where: { guildId_userId: { guildId, userId: target.id } },
        data: { xp: 0, level: 0, messages: 0 },
      });

      const msg = await tGuild(guildId, 'leveling.reset.success', { user: target.toString() });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    const confirmEmbed = warnEmbed('Are you sure? This resets ALL users\' XP, levels, and messages in this server. This action cannot be undone.');
    const confirmed = await confirm(interaction, confirmEmbed);

    if (!confirmed) {
      await interaction.editReply({ embeds: [warnEmbed('Reset cancelled.')], components: [] });
      return;
    }

    await client.db.guildMember.updateMany({
      where: { guildId },
      data: { xp: 0, level: 0, messages: 0 },
    });

    const msg = await tGuild(guildId, 'leveling.reset.all');
    await interaction.editReply({ embeds: [successEmbed(msg)], components: [] });
  },
};

export default command;
