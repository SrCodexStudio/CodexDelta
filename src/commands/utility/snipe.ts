import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { getSnipe } from '../../events/messageDelete';
import { relativeTimestamp } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('snipe')
    .setDescription('Show the last deleted message in this channel'),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const snipe = getSnipe(interaction.channelId);

    if (!snipe) {
      const noMessage = await tGuild(guildId, 'utility.snipe.no_message');
      await interaction.editReply({ embeds: [errorEmbed(noMessage)] });
      return;
    }

    const title = await tGuild(guildId, 'utility.snipe.title');
    const timestamp = relativeTimestamp(new Date(snipe.timestamp));

    const embed = createEmbed(COLORS.info)
      .setTitle(`👀 ${title}`)
      .setDescription(`${snipe.content}\n\nDeleted ${timestamp}`)
      .setAuthor({ name: snipe.author, iconURL: snipe.authorAvatar });

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
