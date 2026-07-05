import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { formatDuration } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('uptime')
    .setDescription('Show how long the bot has been running'),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const uptime = formatDuration(process.uptime() * 1_000);
    const title = await tGuild(guildId, 'utility.uptime.title');

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .setDescription(`\`${uptime}\``);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
