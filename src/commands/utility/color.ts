import { SlashCommandBuilder, ColorResolvable } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { CATEGORIES } from '../../utils/constants';

const HEX_REGEX = /^#?([0-9a-fA-F]{6})$/;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const num = parseInt(hex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l: Math.round(l * 100) };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h: number;
  switch (max) {
    case r:
      h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      break;
    case g:
      h = ((b - r) / d + 2) / 6;
      break;
    default:
      h = ((r - g) / d + 4) / 6;
      break;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('color')
    .setDescription('Display information about a hex color')
    .addStringOption((o) =>
      o.setName('hex').setDescription('Hex color code (e.g. #FF5733 or FF5733)').setRequired(true),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const input = interaction.options.getString('hex', true);
    const match = HEX_REGEX.exec(input);

    if (!match) {
      await interaction.editReply({ embeds: [errorEmbed('Invalid hex color. Use a 6-digit hex code (e.g. `#FF5733` or `FF5733`).')] });
      return;
    }

    const hex = match[1]!.toUpperCase();
    const { r, g, b } = hexToRgb(hex);
    const { h, s, l } = rgbToHsl(r, g, b);

    const title = await tGuild(guildId, 'utility.color.title', { color: `#${hex}` });

    const embed = createEmbed(`#${hex}` as ColorResolvable)
      .setTitle(`🎨 ${title}`)
      .addFields(
        { name: 'HEX', value: `\`#${hex}\``, inline: true },
        { name: 'RGB', value: `\`rgb(${r}, ${g}, ${b})\``, inline: true },
        { name: 'HSL', value: `\`hsl(${h}, ${s}%, ${l}%)\``, inline: true },
      )
      .setThumbnail(`https://singlecolorimage.com/get/${hex}/128x128`);

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
