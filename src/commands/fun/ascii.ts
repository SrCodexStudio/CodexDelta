import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

const ASCII_FONT: Record<string, string[]> = {
  A: ['  █  ', ' █ █ ', '█████', '█   █', '█   █'],
  B: ['████ ', '█   █', '████ ', '█   █', '████ '],
  C: [' ████', '█    ', '█    ', '█    ', ' ████'],
  D: ['████ ', '█   █', '█   █', '█   █', '████ '],
  E: ['█████', '█    ', '████ ', '█    ', '█████'],
  F: ['█████', '█    ', '████ ', '█    ', '█    '],
  G: [' ████', '█    ', '█  ██', '█   █', ' ████'],
  H: ['█   █', '█   █', '█████', '█   █', '█   █'],
  I: ['█████', '  █  ', '  █  ', '  █  ', '█████'],
  J: ['█████', '   █ ', '   █ ', '█  █ ', ' ██  '],
  K: ['█   █', '█  █ ', '███  ', '█  █ ', '█   █'],
  L: ['█    ', '█    ', '█    ', '█    ', '█████'],
  M: ['█   █', '██ ██', '█ █ █', '█   █', '█   █'],
  N: ['█   █', '██  █', '█ █ █', '█  ██', '█   █'],
  O: [' ███ ', '█   █', '█   █', '█   █', ' ███ '],
  P: ['████ ', '█   █', '████ ', '█    ', '█    '],
  Q: [' ███ ', '█   █', '█ █ █', '█  █ ', ' ██ █'],
  R: ['████ ', '█   █', '████ ', '█  █ ', '█   █'],
  S: [' ████', '█    ', ' ███ ', '    █', '████ '],
  T: ['█████', '  █  ', '  █  ', '  █  ', '  █  '],
  U: ['█   █', '█   █', '█   █', '█   █', ' ███ '],
  V: ['█   █', '█   █', '█   █', ' █ █ ', '  █  '],
  W: ['█   █', '█   █', '█ █ █', '██ ██', '█   █'],
  X: ['█   █', ' █ █ ', '  █  ', ' █ █ ', '█   █'],
  Y: ['█   █', ' █ █ ', '  █  ', '  █  ', '  █  '],
  Z: ['█████', '   █ ', '  █  ', ' █   ', '█████'],
  ' ': ['     ', '     ', '     ', '     ', '     '],
};

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ascii')
    .setDescription('Convert text to big ASCII block letters')
    .addStringOption((o) =>
      o.setName('text').setDescription('Text to convert (A-Z, max 10 chars)').setRequired(true).setMaxLength(10),
    ),
  category: CATEGORIES.fun,
  cooldown: 5,
  async execute(interaction) {
    await interaction.deferReply();

    const input = interaction.options.getString('text', true).toUpperCase();
    const letters = [...input].filter((c) => c in ASCII_FONT);

    if (letters.length === 0) {
      const embed = createEmbed(COLORS.error)
        .setDescription('Please provide at least one letter (A-Z).');
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    const lines: string[] = [];
    for (let row = 0; row < 5; row++) {
      const parts: string[] = [];
      for (const letter of letters) {
        parts.push(ASCII_FONT[letter]![row]!);
      }
      lines.push(parts.join(' '));
    }

    const result = lines.join('\n');

    if (result.length > 1900) {
      const embed = createEmbed(COLORS.warning)
        .setDescription('The result is too long! Try fewer characters.');
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    const embed = createEmbed(COLORS.fun)
      .setTitle('🔤 ASCII Art')
      .setDescription(`\`\`\`\n${result}\n\`\`\``);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
