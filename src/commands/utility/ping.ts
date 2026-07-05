import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, EMOJIS, CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check the bot\'s latency'),
  category: CATEGORIES.utility,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const sent = await interaction.deferReply({ fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    const apiLatency = Math.round(client.ws.ping);

    const title = await tGuild(guildId, 'utility.ping.title');
    const latencyLabel = await tGuild(guildId, 'utility.ping.latency');
    const apiLabel = await tGuild(guildId, 'utility.ping.api');

    const embed = createEmbed(COLORS.success)
      .setTitle(`🏓 ${title}`)
      .addFields(
        { name: latencyLabel, value: `\`${latency}ms\``, inline: true },
        { name: apiLabel, value: `\`${apiLatency}ms\``, inline: true },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
