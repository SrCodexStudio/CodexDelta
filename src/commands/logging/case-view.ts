import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { fullTimestamp } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('case-view')
    .setDescription('View a specific mod case by ID')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addIntegerOption((o) =>
      o.setName('id').setDescription('The case ID to view').setRequired(true),
    ),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const caseId = interaction.options.getInteger('id', true);

    const modCase = await db.modCase.findFirst({
      where: { id: caseId, guildId },
    });

    if (!modCase) {
      const msg = await tGuild(guildId, 'logging.case.not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'logging.case.title', { id: modCase.id });

    const embed = createEmbed(COLORS.log)
      .setTitle(title)
      .addFields(
        { name: 'Action', value: modCase.action, inline: true },
        { name: 'User', value: `<@${modCase.userId}>`, inline: true },
        { name: 'Moderator', value: `<@${modCase.moderatorId}>`, inline: true },
        { name: 'Reason', value: modCase.reason },
        { name: 'Date', value: fullTimestamp(modCase.createdAt), inline: true },
      );

    if (modCase.duration) {
      embed.addFields({ name: 'Duration', value: modCase.duration, inline: true });
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
