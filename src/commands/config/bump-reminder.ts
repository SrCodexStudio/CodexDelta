import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('bump-reminder')
    .setDescription('Configure bump reminders')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Set the channel for bump reminders')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('The channel for bump reminders')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('view').setDescription('View the current bump reminder channel'),
    )
    .addSubcommand((sub) =>
      sub.setName('disable').setDescription('Disable bump reminders'),
    ),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();

    await ensureGuild(guildId);

    if (subcommand === 'set') {
      const channel = interaction.options.getChannel('channel', true);

      await db.guild.update({
        where: { id: guildId },
        data: { bumpReminderChannelId: channel.id },
      });

      const msg = await tGuild(guildId, 'config.bump_reminder.set_success', {
        channel: channel.id,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    if (subcommand === 'view') {
      const guild = await db.guild.findUnique({
        where: { id: guildId },
        select: { bumpReminderChannelId: true },
      });

      if (!guild?.bumpReminderChannelId) {
        const msg = await tGuild(guildId, 'config.bump_reminder.not_configured');
        await interaction.editReply({ embeds: [infoEmbed(msg)] });
        return;
      }

      const title = await tGuild(guildId, 'config.bump_reminder.view_title');
      const channelLabel = await tGuild(guildId, 'config.bump_reminder.label_channel');

      const embed = createEmbed(COLORS.primary)
        .setTitle(`🔔 ${title}`)
        .addFields({ name: channelLabel, value: `<#${guild.bumpReminderChannelId}>`, inline: true });

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === 'disable') {
      const guild = await db.guild.findUnique({
        where: { id: guildId },
        select: { bumpReminderChannelId: true },
      });

      if (!guild?.bumpReminderChannelId) {
        const msg = await tGuild(guildId, 'config.bump_reminder.not_configured');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      await db.guild.update({
        where: { id: guildId },
        data: { bumpReminderChannelId: null },
      });

      const msg = await tGuild(guildId, 'config.bump_reminder.disabled');
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    }
  },
};

export default command;
