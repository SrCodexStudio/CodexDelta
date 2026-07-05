import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('suggest-stats')
    .setDescription('Show suggestion statistics')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.suggestion,
  async execute(interaction, client) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;

    await ensureGuild(guildId);

    const [total, pending, approved, denied] = await Promise.all([
      db.suggestion.count({ where: { guildId } }),
      db.suggestion.count({ where: { guildId, status: 'pending' } }),
      db.suggestion.count({ where: { guildId, status: 'approved' } }),
      db.suggestion.count({ where: { guildId, status: 'denied' } }),
    ]);

    const topSuggestions = await db.suggestion.findMany({
      where: { guildId },
      orderBy: { upvotes: 'desc' },
      take: 5,
    });

    const title = await tGuild(guildId, 'suggestion.stats.title');
    const totalLabel = await tGuild(guildId, 'suggestion.stats.total');
    const pendingLabel = await tGuild(guildId, 'suggestion.stats.pending');
    const approvedLabel = await tGuild(guildId, 'suggestion.stats.approved');
    const deniedLabel = await tGuild(guildId, 'suggestion.stats.denied');
    const topLabel = await tGuild(guildId, 'suggestion.stats.top');

    const topList = topSuggestions.length > 0
      ? topSuggestions
          .map((s, i) => {
            const preview = s.content.length > 50 ? `${s.content.slice(0, 50)}...` : s.content;
            return `**${i + 1}.** #${s.id} - ${preview} (${EMOJIS.arrow_up} ${s.upvotes} / ${EMOJIS.arrow_down} ${s.downvotes})`;
          })
          .join('\n')
      : '-';

    const embed = createEmbed(COLORS.primary)
      .setTitle(`${EMOJIS.suggestion} ${title}`)
      .addFields(
        { name: totalLabel, value: `${total}`, inline: true },
        { name: pendingLabel, value: `${pending}`, inline: true },
        { name: '​', value: '​', inline: true },
        { name: approvedLabel, value: `${approved}`, inline: true },
        { name: deniedLabel, value: `${denied}`, inline: true },
        { name: '​', value: '​', inline: true },
        { name: topLabel, value: topList },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
