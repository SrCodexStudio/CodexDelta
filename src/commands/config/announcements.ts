import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, TextChannel } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('announcement')
    .setDescription('Send an announcement to a channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('The channel to send the announcement to')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName('message')
        .setDescription('The announcement message')
        .setRequired(true)
        .setMaxLength(4000),
    )
    .addBooleanOption((o) =>
      o.setName('embed').setDescription('Send as an embed (default: false)'),
    )
    .addRoleOption((o) =>
      o.setName('role').setDescription('Role to ping before the announcement'),
    ),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const guildId = interaction.guild!.id;
    const channel = interaction.options.getChannel('channel', true) as TextChannel;
    const message = interaction.options.getString('message', true);
    const asEmbed = interaction.options.getBoolean('embed') ?? false;
    const role = interaction.options.getRole('role');

    const targetChannel = interaction.guild!.channels.cache.get(channel.id) as TextChannel | undefined;

    if (!targetChannel) {
      const msg = await tGuild(guildId, 'config.announcement.channel_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const botMember = interaction.guild!.members.me;
    if (!botMember || !targetChannel.permissionsFor(botMember).has('SendMessages')) {
      const msg = await tGuild(guildId, 'config.announcement.no_permission');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const pingContent = role ? `${role}` : undefined;

    if (asEmbed) {
      const embed = createEmbed(COLORS.primary)
        .setTitle('📢 Announcement')
        .setDescription(message)
        .setFooter({ text: `Sent by ${interaction.user.tag}` });

      await targetChannel.send({
        content: pingContent,
        embeds: [embed],
      });
    } else {
      const fullMessage = pingContent ? `${pingContent}\n\n${message}` : message;
      await targetChannel.send({ content: fullMessage });
    }

    const msg = await tGuild(guildId, 'config.announcement.success', {
      channel: channel.id,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
