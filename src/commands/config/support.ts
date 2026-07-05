import { SlashCommandBuilder, version as djsVersion } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS, BOT_NAME, BOT_GITHUB } from '../../utils/constants';
import { formatDuration } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('support')
    .setDescription('Show support information and bot details'),
  category: CATEGORIES.config,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const title = await tGuild(guildId, 'config.support.title');
    const githubLabel = await tGuild(guildId, 'config.support.github');
    const versionLabel = await tGuild(guildId, 'config.support.version');
    const nodeLabel = await tGuild(guildId, 'config.support.node');
    const djsLabel = await tGuild(guildId, 'config.support.discord_js');
    const uptimeLabel = await tGuild(guildId, 'config.support.uptime');
    const supportLabel = await tGuild(guildId, 'config.support.support_info');

    const embed = createEmbed(COLORS.info)
      .setTitle(`${BOT_NAME} - ${title}`)
      .setThumbnail(client.user!.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: githubLabel, value: `[${BOT_GITHUB}](${BOT_GITHUB})`, inline: false },
        { name: supportLabel, value: `[GitHub Issues](${BOT_GITHUB}/issues)`, inline: false },
        { name: versionLabel, value: `\`1.0.0\``, inline: true },
        { name: nodeLabel, value: `\`${process.version}\``, inline: true },
        { name: djsLabel, value: `\`v${djsVersion}\``, inline: true },
        { name: uptimeLabel, value: `\`${formatDuration(process.uptime() * 1_000)}\``, inline: true },
      )
      .setFooter({ text: `${BOT_NAME} | ${BOT_GITHUB}` });

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
