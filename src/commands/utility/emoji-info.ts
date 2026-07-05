import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { relativeTimestamp, fullTimestamp } from '../../utils/time';

const CUSTOM_EMOJI_REGEX = /^<(a?):(\w+):(\d+)>$/;
const DISCORD_EPOCH = 1_420_070_400_000;

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('emoji-info')
    .setDescription('Display information about a custom emoji')
    .addStringOption((o) =>
      o.setName('emoji').setDescription('The custom emoji to inspect').setRequired(true),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const input = interaction.options.getString('emoji', true);
    const match = CUSTOM_EMOJI_REGEX.exec(input);

    if (!match) {
      const notFound = await tGuild(guildId, 'utility.emoji_info.not_found');
      await interaction.editReply({ embeds: [errorEmbed(notFound)] });
      return;
    }

    const animated = match[1] === 'a';
    const name = match[2]!;
    const id = match[3]!;

    const extension = animated ? 'gif' : 'png';
    const url = `https://cdn.discordapp.com/emojis/${id}.${extension}`;
    const createdAt = new Date(Number(BigInt(id) >> 22n) + DISCORD_EPOCH);

    const title = await tGuild(guildId, 'utility.emoji_info.title', { emoji: name });

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .setThumbnail(url)
      .addFields(
        { name: 'Name', value: `\`${name}\``, inline: true },
        { name: 'ID', value: `\`${id}\``, inline: true },
        { name: 'Animated', value: animated ? '✅ Yes' : '❌ No', inline: true },
        { name: 'Created', value: `${fullTimestamp(createdAt)}\n${relativeTimestamp(createdAt)}`, inline: false },
        { name: 'URL', value: `[Click here](${url})`, inline: false },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
