import { SlashCommandBuilder, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { truncate } from '../../utils/helpers';
import { relativeTimestamp, fullTimestamp } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('first-message')
    .setDescription('Find and link to the first message in a channel')
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('The channel to search (defaults to current)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    ),
  category: CATEGORIES.utility,
  cooldown: 10,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const targetChannel = interaction.options.getChannel('channel') ?? interaction.channel!;
    const resolved = await interaction.guild!.channels.fetch(targetChannel.id);

    if (!resolved || !resolved.isTextBased()) {
      await interaction.editReply({
        embeds: [errorEmbed('Could not access that channel.')],
      });
      return;
    }

    const messages = await resolved.messages.fetch({ after: '0', limit: 1 });
    const firstMessage = messages.first();

    if (!firstMessage) {
      await interaction.editReply({
        embeds: [errorEmbed('No messages found in that channel.')],
      });
      return;
    }

    const title = await tGuild(guildId, 'utility.first_message.title', { channel: resolved.name });
    const messageLink = `https://discord.com/channels/${guildId}/${resolved.id}/${firstMessage.id}`;
    const content = firstMessage.content
      ? truncate(firstMessage.content, 512)
      : '*No text content*';

    const embed = createEmbed(COLORS.info)
      .setTitle(title)
      .setDescription(content)
      .addFields(
        { name: 'Author', value: `${firstMessage.author}`, inline: true },
        { name: 'Date', value: `${fullTimestamp(firstMessage.createdAt)}\n${relativeTimestamp(firstMessage.createdAt)}`, inline: true },
        { name: 'Link', value: `[Jump to message](${messageLink})`, inline: false },
      );

    if (firstMessage.attachments.size > 0) {
      const firstAttachment = firstMessage.attachments.first();
      if (firstAttachment?.contentType?.startsWith('image/')) {
        embed.setImage(firstAttachment.url);
      }
    }

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
