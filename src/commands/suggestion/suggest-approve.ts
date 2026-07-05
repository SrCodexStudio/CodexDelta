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
    .setName('suggest-approve')
    .setDescription('Approve a suggestion')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addIntegerOption((o) =>
      o.setName('id').setDescription('Suggestion ID').setRequired(true).setMinValue(1),
    )
    .addStringOption((o) =>
      o.setName('response').setDescription('Response to the suggestion'),
    ),
  category: CATEGORIES.suggestion,
  async execute(interaction, client) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const suggestionId = interaction.options.getInteger('id', true);
    const response = interaction.options.getString('response');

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
        status: 'approved',
        reviewerId: interaction.user.id,
        response: response ?? undefined,
      },
    });

    const config = await db.suggestConfig.findUnique({ where: { guildId } });

    if (config?.channelId && suggestion.messageId) {
      const channel = interaction.guild!.channels.cache.get(config.channelId) as TextChannel | undefined;
      if (channel) {
        const original = await channel.messages.fetch(suggestion.messageId).catch(() => null);
        if (original) {
          const oldEmbed = original.embeds[0];
          const approvedLabel = await tGuild(guildId, 'suggestion.status.approved');
          const reviewerLabel = await tGuild(guildId, 'suggestion.reviewer');
          const responseLabel = await tGuild(guildId, 'suggestion.response');

          const updated = EmbedBuilder.from(oldEmbed!)
            .setColor(COLORS.success)
            .setFooter({ text: `${approvedLabel} | CodexDelta` });

          updated.addFields({ name: reviewerLabel, value: `${interaction.user}`, inline: true });

          if (response) {
            updated.addFields({ name: responseLabel, value: response });
          }

          await original.edit({ embeds: [updated] });
        }
      }
    }

    if (config?.approvedChannelId && suggestion.messageId) {
      const approvedChannel = interaction.guild!.channels.cache.get(config.approvedChannelId) as TextChannel | undefined;
      if (approvedChannel) {
        const approvedLabel = await tGuild(guildId, 'suggestion.status.approved');
        const reviewerLabel = await tGuild(guildId, 'suggestion.reviewer');
        const responseLabel = await tGuild(guildId, 'suggestion.response');

        const embed = createEmbed(COLORS.success)
          .setTitle(`${EMOJIS.success} Suggestion #${suggestionId}`)
          .setDescription(suggestion.content)
          .addFields(
            { name: reviewerLabel, value: `${interaction.user}`, inline: true },
          )
          .setFooter({ text: `${approvedLabel} | CodexDelta` });

        if (response) {
          embed.addFields({ name: responseLabel, value: response });
        }

        await approvedChannel.send({ embeds: [embed] });
      }
    }

    const msg = await tGuild(guildId, 'suggestion.approve.success', { id: suggestionId });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
