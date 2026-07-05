import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('starboard')
    .setDescription('Configure the starboard system')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Set up or update starboard settings')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('The channel for starred messages')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        )
        .addIntegerOption((o) =>
          o
            .setName('threshold')
            .setDescription('Stars needed to post (default: 3)')
            .setMinValue(1)
            .setMaxValue(25),
        )
        .addStringOption((o) =>
          o
            .setName('emoji')
            .setDescription('The emoji to use for starring (default: ⭐)')
            .setMaxLength(64),
        )
        .addBooleanOption((o) =>
          o.setName('self-star').setDescription('Allow users to star their own messages'),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('view').setDescription('View current starboard configuration'),
    )
    .addSubcommand((sub) =>
      sub.setName('disable').setDescription('Disable the starboard system'),
    ),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();

    await ensureGuild(guildId);

    if (subcommand === 'set') {
      const channel = interaction.options.getChannel('channel', true);
      const threshold = interaction.options.getInteger('threshold');
      const emoji = interaction.options.getString('emoji');
      const selfStar = interaction.options.getBoolean('self-star');

      await db.starboardConfig.upsert({
        where: { guildId },
        create: {
          guildId,
          channelId: channel.id,
          threshold: threshold ?? 3,
          emoji: emoji ?? '⭐',
          selfStar: selfStar ?? false,
        },
        update: {
          channelId: channel.id,
          ...(threshold !== null && { threshold }),
          ...(emoji !== null && { emoji }),
          ...(selfStar !== null && { selfStar }),
        },
      });

      await db.guild.update({
        where: { id: guildId },
        data: { starboardEnabled: true },
      });

      const msg = await tGuild(guildId, 'config.starboard.set_success', {
        channel: channel.id,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    if (subcommand === 'view') {
      const config = await db.starboardConfig.findUnique({
        where: { guildId },
      });

      if (!config) {
        const msg = await tGuild(guildId, 'config.starboard.not_configured');
        await interaction.editReply({ embeds: [infoEmbed(msg)] });
        return;
      }

      const title = await tGuild(guildId, 'config.starboard.view_title');
      const channelLabel = await tGuild(guildId, 'config.starboard.label_channel');
      const thresholdLabel = await tGuild(guildId, 'config.starboard.label_threshold');
      const emojiLabel = await tGuild(guildId, 'config.starboard.label_emoji');
      const selfStarLabel = await tGuild(guildId, 'config.starboard.label_self_star');

      const embed = createEmbed(COLORS.starboard)
        .setTitle(`${EMOJIS.starboard} ${title}`)
        .addFields(
          { name: channelLabel, value: config.channelId ? `<#${config.channelId}>` : 'Not set', inline: true },
          { name: thresholdLabel, value: `${config.threshold}`, inline: true },
          { name: emojiLabel, value: config.emoji, inline: true },
          { name: selfStarLabel, value: config.selfStar ? EMOJIS.success : EMOJIS.error, inline: true },
        );

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === 'disable') {
      const existing = await db.starboardConfig.findUnique({
        where: { guildId },
      });

      if (!existing) {
        const msg = await tGuild(guildId, 'config.starboard.not_configured');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      await db.starboardConfig.delete({ where: { guildId } });

      await db.guild.update({
        where: { id: guildId },
        data: { starboardEnabled: false },
      });

      const msg = await tGuild(guildId, 'config.starboard.disabled');
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    }
  },
};

export default command;
