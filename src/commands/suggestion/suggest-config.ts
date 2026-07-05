import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('suggest-config')
    .setDescription('Configure the suggestion system')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel for suggestions')
        .addChannelTypes(ChannelType.GuildText),
    )
    .addChannelOption((o) =>
      o
        .setName('review_channel')
        .setDescription('Channel for reviewing suggestions')
        .addChannelTypes(ChannelType.GuildText),
    )
    .addChannelOption((o) =>
      o
        .setName('approved_channel')
        .setDescription('Channel for approved suggestions')
        .addChannelTypes(ChannelType.GuildText),
    )
    .addChannelOption((o) =>
      o
        .setName('denied_channel')
        .setDescription('Channel for denied suggestions')
        .addChannelTypes(ChannelType.GuildText),
    )
    .addRoleOption((o) =>
      o.setName('staff_role').setDescription('Staff role for managing suggestions'),
    )
    .addBooleanOption((o) =>
      o.setName('anonymous').setDescription('Allow anonymous suggestions'),
    )
    .addBooleanOption((o) =>
      o.setName('auto_thread').setDescription('Automatically create threads on suggestions'),
    ),
  category: CATEGORIES.suggestion,
  async execute(interaction, client) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;

    const channel = interaction.options.getChannel('channel');
    const reviewChannel = interaction.options.getChannel('review_channel');
    const approvedChannel = interaction.options.getChannel('approved_channel');
    const deniedChannel = interaction.options.getChannel('denied_channel');
    const staffRole = interaction.options.getRole('staff_role');
    const anonymous = interaction.options.getBoolean('anonymous');
    const autoThread = interaction.options.getBoolean('auto_thread');

    await ensureGuild(guildId);

    const updateData: Record<string, unknown> = {};
    if (channel !== null) updateData.channelId = channel.id;
    if (reviewChannel !== null) updateData.reviewChannelId = reviewChannel.id;
    if (approvedChannel !== null) updateData.approvedChannelId = approvedChannel.id;
    if (deniedChannel !== null) updateData.deniedChannelId = deniedChannel.id;
    if (staffRole !== null) updateData.staffRoleId = staffRole.id;
    if (anonymous !== null) updateData.anonymousAllowed = anonymous;
    if (autoThread !== null) updateData.autoThread = autoThread;

    const config = await db.suggestConfig.upsert({
      where: { guildId },
      create: { guildId, ...updateData },
      update: updateData,
    });

    const channelLabel = await tGuild(guildId, 'suggestion.config.channel');
    const reviewLabel = await tGuild(guildId, 'suggestion.config.review_channel');
    const approvedLabel = await tGuild(guildId, 'suggestion.config.approved_channel');
    const deniedLabel = await tGuild(guildId, 'suggestion.config.denied_channel');
    const staffLabel = await tGuild(guildId, 'suggestion.config.staff_role');
    const anonymousLabel = await tGuild(guildId, 'suggestion.config.anonymous');
    const threadLabel = await tGuild(guildId, 'suggestion.config.auto_thread');
    const title = await tGuild(guildId, 'suggestion.config.title');
    const notSet = await tGuild(guildId, 'common.not_set');

    const embed = createEmbed(COLORS.primary)
      .setTitle(`${EMOJIS.suggestion} ${title}`)
      .addFields(
        { name: channelLabel, value: config.channelId ? `<#${config.channelId}>` : notSet, inline: true },
        { name: reviewLabel, value: config.reviewChannelId ? `<#${config.reviewChannelId}>` : notSet, inline: true },
        { name: approvedLabel, value: config.approvedChannelId ? `<#${config.approvedChannelId}>` : notSet, inline: true },
        { name: deniedLabel, value: config.deniedChannelId ? `<#${config.deniedChannelId}>` : notSet, inline: true },
        { name: staffLabel, value: config.staffRoleId ? `<@&${config.staffRoleId}>` : notSet, inline: true },
        { name: anonymousLabel, value: config.anonymousAllowed ? EMOJIS.success : EMOJIS.error, inline: true },
        { name: threadLabel, value: config.autoThread ? EMOJIS.success : EMOJIS.error, inline: true },
      );

    const msg = await tGuild(guildId, 'suggestion.config.success');
    await interaction.editReply({ embeds: [successEmbed(msg), embed] });
  },
};

export default command;
