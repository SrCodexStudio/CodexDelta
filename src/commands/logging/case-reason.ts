import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('case-reason')
    .setDescription('Update the reason for a mod case')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addIntegerOption((o) =>
      o.setName('id').setDescription('The case ID to update').setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('reason').setDescription('The new reason for this case').setRequired(true),
    ),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const caseId = interaction.options.getInteger('id', true);
    const reason = interaction.options.getString('reason', true);

    const modCase = await db.modCase.findFirst({
      where: { id: caseId, guildId },
    });

    if (!modCase) {
      const msg = await tGuild(guildId, 'logging.case.not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await db.modCase.update({
      where: { id: caseId },
      data: { reason },
    });

    const msg = await tGuild(guildId, 'logging.case.reason_updated', { id: caseId });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
