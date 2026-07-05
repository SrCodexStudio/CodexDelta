import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { CATEGORIES, COLORS, BOT_NAME, BOT_GITHUB, BOT_INVITE } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('invite')
    .setDescription('Get the bot invite link and info'),
  category: CATEGORIES.config,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const totalUsers = client.guilds.cache.reduce((acc, g) => acc + g.memberCount, 0);

    const inviteUrl = `${BOT_INVITE}?client_id=${client.user!.id}&permissions=8&scope=bot%20applications.commands`;

    const title = await tGuild(guildId, 'config.invite.title');
    const inviteLabel = await tGuild(guildId, 'config.invite.invite_link');
    const githubLabel = await tGuild(guildId, 'config.invite.github');
    const serversLabel = await tGuild(guildId, 'config.invite.servers');
    const usersLabel = await tGuild(guildId, 'config.invite.users');

    const embed = createEmbed(COLORS.primary)
      .setTitle(`${BOT_NAME} - ${title}`)
      .setThumbnail(client.user!.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: inviteLabel, value: `[Click here](${inviteUrl})`, inline: false },
        { name: githubLabel, value: `[${BOT_GITHUB}](${BOT_GITHUB})`, inline: false },
        { name: serversLabel, value: `\`${formatNumber(client.guilds.cache.size)}\``, inline: true },
        { name: usersLabel, value: `\`${formatNumber(totalUsers)}\``, inline: true },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
