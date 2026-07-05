import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber, chunk, progressBar } from '../../utils/helpers';
import { paginate } from '../../utils/pagination';
import { xpForLevel, totalXpForLevel } from '../../modules/leveling/calculator';

const USERS_PER_PAGE = 10;
const MEDALS = ['👑', '🥈', '🥉'] as const;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-leaderboard-card')
    .setDescription('View a detailed XP leaderboard with progress bars'),
  category: CATEGORIES.leveling,
  cooldown: 10,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const members = await client.db.guildMember.findMany({
      where: { guildId, xp: { gt: 0 } },
      orderBy: { xp: 'desc' },
      take: 20,
    });

    const title = await tGuild(guildId, 'leveling.leaderboard.title');

    if (members.length === 0) {
      const embed = createEmbed(COLORS.leveling)
        .setTitle(`${EMOJIS.trophy} ${title}`)
        .setDescription('No ranked members yet.');

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    const chunks = chunk(members, USERS_PER_PAGE);

    const pages = chunks.map((group, pageIndex) => {
      const lines = group.map((m, i) => {
        const rank = pageIndex * USERS_PER_PAGE + i + 1;
        const medal = rank <= 3 ? MEDALS[rank - 1] : `\`#${rank}\``;

        const currentLevelXp = totalXpForLevel(m.level);
        const nextLevelXp = xpForLevel(m.level);
        const currentXp = m.xp - currentLevelXp;
        const bar = progressBar(currentXp, nextLevelXp, 8);
        const percentage = Math.floor((currentXp / nextLevelXp) * 100);

        return [
          `${medal} <@${m.userId}>`,
          `  ${EMOJIS.arrow_up} Lv.**${m.level}** -- ${formatNumber(m.xp)} XP -- ${formatNumber(m.messages)} msgs`,
          `  ${bar} ${percentage}%`,
        ].join('\n');
      });

      return createEmbed(COLORS.leveling)
        .setTitle(`${EMOJIS.trophy} ${title} -- Detailed`)
        .setDescription(lines.join('\n\n'));
    });

    await paginate(interaction, pages);
  },
};

export default command;
