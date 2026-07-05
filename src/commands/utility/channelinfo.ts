import { SlashCommandBuilder, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { relativeTimestamp, fullTimestamp } from '../../utils/time';

const channelTypeNames: Record<number, string> = {
  [ChannelType.GuildText]: 'Text',
  [ChannelType.GuildVoice]: 'Voice',
  [ChannelType.GuildCategory]: 'Category',
  [ChannelType.GuildAnnouncement]: 'Announcement',
  [ChannelType.GuildStageVoice]: 'Stage',
  [ChannelType.GuildForum]: 'Forum',
  [ChannelType.GuildMedia]: 'Media',
  [ChannelType.PublicThread]: 'Public Thread',
  [ChannelType.PrivateThread]: 'Private Thread',
  [ChannelType.AnnouncementThread]: 'Announcement Thread',
};

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('channelinfo')
    .setDescription('Display detailed information about a channel')
    .addChannelOption((o) =>
      o.setName('channel').setDescription('The channel to inspect (defaults to current)'),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const channel = interaction.options.getChannel('channel') ?? interaction.channel!;
    const resolved = await interaction.guild!.channels.fetch(channel.id);
    if (!resolved) {
      await interaction.editReply({ content: 'Channel not found.' });
      return;
    }

    const title = await tGuild(guildId, 'utility.channelinfo.title', { channel: resolved.name });
    const idLabel = await tGuild(guildId, 'utility.channelinfo.id');
    const typeLabel = await tGuild(guildId, 'utility.channelinfo.type');
    const topicLabel = await tGuild(guildId, 'utility.channelinfo.topic');
    const createdLabel = await tGuild(guildId, 'utility.channelinfo.created');
    const slowmodeLabel = await tGuild(guildId, 'utility.channelinfo.slowmode');
    const nsfwLabel = await tGuild(guildId, 'utility.channelinfo.nsfw');
    const positionLabel = await tGuild(guildId, 'utility.channelinfo.position');

    const typeName = channelTypeNames[resolved.type] ?? 'Unknown';

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .addFields(
        { name: idLabel, value: `\`${resolved.id}\``, inline: true },
        { name: typeLabel, value: `\`${typeName}\``, inline: true },
      );

    if ('position' in resolved && typeof resolved.position === 'number') {
      embed.addFields({ name: positionLabel, value: `\`${resolved.position}\``, inline: true });
    }

    if (resolved.isTextBased() && 'topic' in resolved) {
      embed.addFields({
        name: topicLabel,
        value: resolved.topic || 'None',
        inline: false,
      });
    }

    if ('rateLimitPerUser' in resolved) {
      const slowmode = resolved.rateLimitPerUser ?? 0;
      embed.addFields({
        name: slowmodeLabel,
        value: slowmode > 0 ? `\`${slowmode}s\`` : 'Off',
        inline: true,
      });
    }

    if ('nsfw' in resolved) {
      embed.addFields({
        name: nsfwLabel,
        value: resolved.nsfw ? '✅ Yes' : '❌ No',
        inline: true,
      });
    }

    if (resolved.type === ChannelType.GuildVoice || resolved.type === ChannelType.GuildStageVoice) {
      if ('bitrate' in resolved) {
        embed.addFields({
          name: 'Bitrate',
          value: `\`${resolved.bitrate / 1000}kbps\``,
          inline: true,
        });
      }
      if ('userLimit' in resolved) {
        embed.addFields({
          name: 'User Limit',
          value: resolved.userLimit ? `\`${resolved.userLimit}\`` : 'Unlimited',
          inline: true,
        });
      }
    }

    if (resolved.createdAt) {
      embed.addFields({
        name: createdLabel,
        value: `${fullTimestamp(resolved.createdAt)}\n${relativeTimestamp(resolved.createdAt)}`,
        inline: false,
      });
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
