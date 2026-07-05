import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('member-count')
    .setDescription('Set a voice channel to display the server member count')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Voice channel to display member count')
        .addChannelTypes(ChannelType.GuildVoice)
        .setRequired(true),
    ),
  category: CATEGORIES.welcome,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const channel = interaction.options.getChannel('channel', true);
    const voiceChannel = interaction.guild!.channels.cache.get(channel.id);

    if (!voiceChannel) {
      await interaction.editReply({ embeds: [errorEmbed('Channel not found.')] });
      return;
    }

    const memberCount = interaction.guild!.memberCount;

    try {
      await voiceChannel.setName(`Members: ${memberCount}`);
      const text = await tGuild(guildId, 'welcome.member_count.success', { channel: `<#${channel.id}>` });
      await interaction.editReply({ embeds: [successEmbed(text)] });
    } catch {
      await interaction.editReply({
        embeds: [errorEmbed('Failed to update channel name. Check bot permissions.')],
      });
    }
  },
};

export default command;
