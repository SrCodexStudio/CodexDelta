import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { fullTimestamp } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('audit')
    .setDescription('View the last 10 mod actions in this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const cases = await db.modCase.findMany({
      where: { guildId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    if (cases.length === 0) {
      const msg = await tGuild(guildId, 'logging.case.not_found');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    const entries: string[] = [];
    for (const c of cases) {
      const entry = await tGuild(guildId, 'logging.case.entry', {
        id: c.id,
        action: c.action,
        mod: c.moderatorId,
        date: fullTimestamp(c.createdAt),
        reason: c.reason,
      });
      entries.push(entry);
    }

    const embed = createEmbed(COLORS.log)
      .setTitle('Recent Mod Actions')
      .setDescription(entries.join('\n\n'));

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
