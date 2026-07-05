import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  TextChannel,
  EmbedBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed, successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('suggest-deny')
    .setDescription('Deny a suggestion')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((o) =>
      o.setName('id').setDescription('Suggestion ID').setRequired(true).setMinValue(1),
    )
    .addStringOption((o) =>
      o.setName('reason').setDescription('Reason for denial'),
    ),
  category: CATEGORIES.suggestion,
  async execute(interaction, client) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const suggestionId = interaction.options.getInteger('id', true);
    const reason = interaction.options.getString('reason');

    await ensureGuild(guildId);

    const suggestion = await db.suggestion.findFirst({
      where: { id: suggestionId, guildId },
    });

    if (!suggestion) {
      const msg = await tGuild(guildId, 'suggestion.not_found', { id: suggestionId });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (suggestion.status !== 'pending') {
      const msg = await tGuild(guildId, 'suggestion.already_reviewed', { status: suggestion.status });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await db.suggestion.update({
      where: { id: suggestionId },
      data: {
        status: 'denied',
        reviewerId: interaction.user.id,
        response: reason ?? undefined,
      },
    });

    const config = await db.suggestConfig.findUnique({ where: { guildId } });

    if (config?.channelId && suggestion.messageId) {
      const channel = interaction.guild!.channels.cache.get(config.channelId) as TextChannel | undefined;
      if (channel) {
        const original = await channel.messages.fetch(suggestion.messageId).catch(() => null);
        if (original) {
          const oldEmbed = original.embeds[0];
          const deniedLabel = await tGuild(guildId, 'suggestion.status.denied');
          const reviewerLabel = await tGuild(guildId, 'suggestion.reviewer');
          const reasonLabel = await tGuild(guildId, 'suggestion.reason');

          const updated = EmbedBuilder.from(oldEmbed!)
            .setColor(COLORS.error)
            .setFooter({ text: `${deniedLabel} | CodexDelta` });

          updated.addFields({ name: reviewerLabel, value: `${interaction.user}`, inline: true });

          if (reason) {
            updated.addFields({ name: reasonLabel, value: reason });
          }

          await original.edit({ embeds: [updated] });
        }
      }
    }

    if (config?.deniedChannelId && suggestion.messageId) {
      const deniedChannel = interaction.guild!.channels.cache.get(config.deniedChannelId) as TextChannel | undefined;
      if (deniedChannel) {
        const deniedLabel = await tGuild(guildId, 'suggestion.status.denied');
        const reviewerLabel = await tGuild(guildId, 'suggestion.reviewer');
        const reasonLabel = await tGuild(guildId, 'suggestion.reason');

        const embed = createEmbed(COLORS.error)
          .setTitle(`${EMOJIS.error} Suggestion #${suggestionId}`)
          .setDescription(suggestion.content)
          .addFields(
            { name: reviewerLabel, value: `${interaction.user}`, inline: true },
          )
          .setFooter({ text: `${deniedLabel} | CodexDelta` });

        if (reason) {
          embed.addFields({ name: reasonLabel, value: reason });
        }

        await deniedChannel.send({ embeds: [embed] });
      }
    }

    const msg = await tGuild(guildId, 'suggestion.deny.success', { id: suggestionId });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
