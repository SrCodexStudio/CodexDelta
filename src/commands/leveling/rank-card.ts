import { SlashCommandBuilder, ColorResolvable } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { ensureMember } from '../../core/database';
import { CATEGORIES, EMOJIS } from '../../utils/constants';
import { formatNumber, progressBar } from '../../utils/helpers';
import { xpForLevel, totalXpForLevel } from '../../modules/leveling/calculator';

const COLOR_MAP: Record<string, ColorResolvable> = {
  red: '#E74C3C',
  blue: '#3498DB',
  green: '#2ECC71',
  purple: '#9B59B6',
  gold: '#F1C40F',
};

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('rank-card')
    .setDescription('Preview your rank card with a custom color')
    .addStringOption((o) =>
      o
        .setName('color')
        .setDescription('The color theme for your rank card')
        .setRequired(true)
        .addChoices(
          { name: 'Red', value: 'red' },
          { name: 'Blue', value: 'blue' },
          { name: 'Green', value: 'green' },
          { name: 'Purple', value: 'purple' },
          { name: 'Gold', value: 'gold' },
        ),
    ),
  category: CATEGORIES.leveling,
  cooldown: 10,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const color = interaction.options.getString('color', true);
    const resolvedColor = COLOR_MAP[color] ?? '#2ECC71';

    const member = await ensureMember(guildId, interaction.user.id);

    const currentLevelXp = totalXpForLevel(member.level);
    const nextLevelXp = xpForLevel(member.level);
    const currentXp = member.xp - currentLevelXp;

    const rankPosition = await client.db.guildMember.count({
      where: { guildId, xp: { gt: member.xp } },
    }) + 1;

    const bar = progressBar(currentXp, nextLevelXp, 14);
    const percentage = Math.floor((currentXp / nextLevelXp) * 100);

    const embed = createEmbed(resolvedColor)
      .setTitle(`${EMOJIS.leveling} Rank Card Preview -- ${color.charAt(0).toUpperCase() + color.slice(1)}`)
      .setThumbnail(interaction.user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: 'Level', value: `${EMOJIS.arrow_up} ${member.level}`, inline: true },
        { name: 'XP', value: `${formatNumber(currentXp)} / ${formatNumber(nextLevelXp)}`, inline: true },
        { name: 'Rank', value: `${EMOJIS.trophy} #${rankPosition}`, inline: true },
        { name: 'Progress', value: `${bar} ${percentage}%` },
        { name: 'Messages', value: `${formatNumber(member.messages)}`, inline: true },
      )
      .setFooter({ text: `Color: ${color} | CodexDelta` });

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
