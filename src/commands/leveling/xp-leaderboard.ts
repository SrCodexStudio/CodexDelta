import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber, chunk } from '../../utils/helpers';
import { paginate } from '../../utils/pagination';

const USERS_PER_PAGE = 10;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-leaderboard')
    .setDescription('View the server XP leaderboard'),
  category: CATEGORIES.leveling,
  cooldown: 10,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const members = await client.db.guildMember.findMany({
      where: { guildId, xp: { gt: 0 } },
      orderBy: { xp: 'desc' },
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
        const medal = rank === 1 ? EMOJIS.crown : rank === 2 ? EMOJIS.trophy : rank === 3 ? EMOJIS.trophy : `\`#${rank}\``;
        return `${medal} <@${m.userId}> -- Level **${m.level}** -- ${formatNumber(m.xp)} XP`;
      });

      return createEmbed(COLORS.leveling)
        .setTitle(`${EMOJIS.trophy} ${title}`)
        .setDescription(lines.join('\n'));
    });

    await paginate(interaction, pages);
  },
};

export default command;
