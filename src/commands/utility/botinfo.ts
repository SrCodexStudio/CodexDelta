import { SlashCommandBuilder, version as djsVersion } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES, BOT_NAME, BOT_AUTHOR, BOT_GITHUB } from '../../utils/constants';
import { formatDuration } from '../../utils/time';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('botinfo')
    .setDescription('Display bot statistics and information'),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const totalUsers = client.guilds.cache.reduce((acc, g) => acc + g.memberCount, 0);
    const memoryMB = (process.memoryUsage().heapUsed / 1_024 / 1_024).toFixed(2);

    const title = await tGuild(guildId, 'utility.botinfo.title');
    const serversLabel = await tGuild(guildId, 'utility.botinfo.servers');
    const usersLabel = await tGuild(guildId, 'utility.botinfo.users');
    const commandsLabel = await tGuild(guildId, 'utility.botinfo.commands');
    const uptimeLabel = await tGuild(guildId, 'utility.botinfo.uptime');
    const memoryLabel = await tGuild(guildId, 'utility.botinfo.memory');
    const nodeLabel = await tGuild(guildId, 'utility.botinfo.node');
    const djsLabel = await tGuild(guildId, 'utility.botinfo.discord_js');
    const developerLabel = await tGuild(guildId, 'utility.botinfo.developer');

    const embed = createEmbed(COLORS.info)
      .setTitle(`${BOT_NAME} - ${title}`)
      .setThumbnail(client.user!.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: serversLabel, value: `\`${formatNumber(client.guilds.cache.size)}\``, inline: true },
        { name: usersLabel, value: `\`${formatNumber(totalUsers)}\``, inline: true },
        { name: commandsLabel, value: `\`${client.commands.size}\``, inline: true },
        { name: uptimeLabel, value: `\`${formatDuration(process.uptime() * 1_000)}\``, inline: true },
        { name: memoryLabel, value: `\`${memoryMB} MB\``, inline: true },
        { name: nodeLabel, value: `\`${process.version}\``, inline: true },
        { name: djsLabel, value: `\`v${djsVersion}\``, inline: true },
        { name: developerLabel, value: `\`${BOT_AUTHOR}\``, inline: true },
      )
      .setFooter({ text: `${BOT_NAME} | ${BOT_GITHUB}` });

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
