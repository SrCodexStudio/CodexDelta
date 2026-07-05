import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { ensureMember } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { formatNumber, progressBar } from '../../utils/helpers';
import { xpForLevel, totalXpForLevel } from '../../modules/leveling/calculator';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Show your or another user\'s rank card')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user to check the rank of')
        .setRequired(false),
    ),
  category: CATEGORIES.leveling,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const target = interaction.options.getUser('user') ?? interaction.user;
    const member = await ensureMember(guildId, target.id);

    const currentLevelXp = totalXpForLevel(member.level);
    const nextLevelXp = xpForLevel(member.level);
    const currentXp = member.xp - currentLevelXp;

    const rankPosition = await client.db.guildMember.count({
      where: { guildId, xp: { gt: member.xp } },
    }) + 1;

    const title = await tGuild(guildId, 'leveling.rank.title', { user: target.displayName });
    const levelLabel = await tGuild(guildId, 'leveling.rank.level');
    const xpLabel = await tGuild(guildId, 'leveling.rank.xp');
    const rankLabel = await tGuild(guildId, 'leveling.rank.rank_position');
    const progressLabel = await tGuild(guildId, 'leveling.rank.progress');

    const bar = progressBar(currentXp, nextLevelXp, 12);
    const percentage = Math.floor((currentXp / nextLevelXp) * 100);

    const embed = createEmbed(COLORS.leveling)
      .setTitle(`${EMOJIS.leveling} ${title}`)
      .setThumbnail(target.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: levelLabel, value: `${EMOJIS.arrow_up} ${member.level}`, inline: true },
        { name: xpLabel, value: `${formatNumber(currentXp)} / ${formatNumber(nextLevelXp)}`, inline: true },
        { name: rankLabel, value: `${EMOJIS.trophy} #${rankPosition}`, inline: true },
        { name: progressLabel, value: `${bar} ${percentage}%` },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
