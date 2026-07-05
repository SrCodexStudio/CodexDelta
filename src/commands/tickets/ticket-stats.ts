import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-stats')
    .setDescription('Show ticket statistics for this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.tickets,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    try {
      const [total, open, closed] = await Promise.all([
        client.db.ticket.count({ where: { guildId } }),
        client.db.ticket.count({ where: { guildId, status: { in: ['open', 'claimed'] } } }),
        client.db.ticket.count({ where: { guildId, status: 'closed' } }),
      ]);

      const title = await tGuild(guildId, 'tickets.stats.title');
      const totalLabel = await tGuild(guildId, 'tickets.stats.total');
      const openLabel = await tGuild(guildId, 'tickets.stats.open');
      const closedLabel = await tGuild(guildId, 'tickets.stats.closed');

      const embed = createEmbed(COLORS.ticket)
        .setTitle(`${EMOJIS.ticket} ${title}`)
        .addFields(
          { name: totalLabel, value: `${total}`, inline: true },
          { name: openLabel, value: `${open}`, inline: true },
          { name: closedLabel, value: `${closed}`, inline: true },
        );

      await interaction.editReply({ embeds: [embed] });
    } catch {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
    }
  },
};

export default command;
