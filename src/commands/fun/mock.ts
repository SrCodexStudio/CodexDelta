import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('mock')
    .setDescription('Convert text to mOcKiNg CaSe')
    .addStringOption((opt) =>
      opt
        .setName('text')
        .setDescription('The text to convert')
        .setRequired(true)
        .setMaxLength(500),
    ),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const input = interaction.options.getString('text', true);

    const mocked = input
      .split('')
      .map((char, i) => (i % 2 === 0 ? char.toLowerCase() : char.toUpperCase()))
      .join('');

    const title = await tGuild(guildId, 'fun.mock.title');

    const embed = createEmbed(COLORS.fun)
      .setTitle(title)
      .setDescription(mocked);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
