import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const MEDALS = ['🥇', '🥈', '🥉'] as const;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('View the richest members in the server'),
  category: CATEGORIES.economy,
  cooldown: 10,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const members = await db.guildMember.findMany({
      where: { guildId },
      orderBy: { wallet: 'desc' },
      take: 20,
    });

    const sorted = members
      .map((m) => ({ ...m, total: m.wallet + m.bank }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    const title = await tGuild(guildId, 'economy.leaderboard.title');

    const entries = sorted.map((m, i) => {
      const position = i < 3 ? MEDALS[i] : `**${i + 1}.**`;
      return `${position} <@${m.userId}> - ${EMOJIS.coin} ${formatNumber(m.total)}`;
    });

    const description = entries.length > 0
      ? entries.join('\n')
      : 'No economy data yet.';

    const embed = createEmbed(COLORS.economy)
      .setTitle(`${EMOJIS.trophy} ${title}`)
      .setDescription(description);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
