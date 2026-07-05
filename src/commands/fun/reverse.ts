import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('reverse')
    .setDescription('Reverse your text')
    .addStringOption((opt) =>
      opt
        .setName('text')
        .setDescription('The text to reverse')
        .setRequired(true)
        .setMaxLength(500),
    ),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const input = interaction.options.getString('text', true);

    const reversed = [...input].reverse().join('');

    const title = await tGuild(guildId, 'fun.reverse.title');

    const embed = createEmbed(COLORS.fun)
      .setTitle(title)
      .setDescription(reversed);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
