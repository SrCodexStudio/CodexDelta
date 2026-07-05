import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const LOG_TYPE_MAP: Record<string, string> = {
  moderation: 'modLogChannelId',
  messages: 'messageLogChannelId',
  members: 'memberLogChannelId',
  server: 'serverLogChannelId',
  voice: 'voiceLogChannelId',
};

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('setlog')
    .setDescription('Set or disable a log channel for a specific log type')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o
        .setName('type')
        .setDescription('The type of log to configure')
        .setRequired(true)
        .addChoices(
          { name: 'Moderation', value: 'moderation' },
          { name: 'Messages', value: 'messages' },
          { name: 'Members', value: 'members' },
          { name: 'Server', value: 'server' },
          { name: 'Voice', value: 'voice' },
        ),
    )
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('The channel to send logs to (omit to disable)')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false),
    ),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const type = interaction.options.getString('type', true);
    const channel = interaction.options.getChannel('channel');
    const field = LOG_TYPE_MAP[type];

    if (!field) {
      const msg = await tGuild(guildId, 'logging.setlog.types');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const updateData = { [field]: channel ? channel.id : null };

    await db.logConfig.upsert({
      where: { guildId },
      update: updateData,
      create: { guildId, ...updateData },
    });

    if (channel) {
      const msg = await tGuild(guildId, 'logging.setlog.success', {
        type,
        channel: `<#${channel.id}>`,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    } else {
      const msg = await tGuild(guildId, 'logging.setlog.disabled', { type });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    }
  },
};

export default command;
