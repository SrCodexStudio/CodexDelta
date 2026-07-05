import {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, errorEmbed, successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a suggestion')
    .addStringOption((o) =>
      o
        .setName('suggestion')
        .setDescription('Your suggestion')
        .setRequired(true)
        .setMaxLength(1024),
    )
    .addBooleanOption((o) =>
      o.setName('anonymous').setDescription('Submit anonymously (if allowed)'),
    ),
  category: CATEGORIES.suggestion,
  cooldown: 60,
  async execute(interaction, client) {
    await interaction.deferReply({ flags: 64 });

    const guildId = interaction.guild!.id;
    const content = interaction.options.getString('suggestion', true);
    const wantsAnonymous = interaction.options.getBoolean('anonymous') ?? false;

    await ensureGuild(guildId);

    const config = await db.suggestConfig.findUnique({
      where: { guildId },
    });

    if (!config?.channelId) {
      const msg = await tGuild(guildId, 'suggestion.not_configured');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const channel = interaction.guild!.channels.cache.get(config.channelId) as TextChannel | undefined;
    if (!channel) {
      const msg = await tGuild(guildId, 'suggestion.channel_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const isAnonymous = wantsAnonymous && config.anonymousAllowed;

    const suggestion = await db.suggestion.create({
      data: {
        guildId,
        userId: interaction.user.id,
        content,
      },
    });

    const authorName = isAnonymous
      ? await tGuild(guildId, 'suggestion.anonymous')
      : interaction.user.tag;
    const authorIcon = isAnonymous ? undefined : interaction.user.displayAvatarURL();

    const pendingLabel = await tGuild(guildId, 'suggestion.status.pending');
    const upvotesLabel = await tGuild(guildId, 'suggestion.upvotes');
    const downvotesLabel = await tGuild(guildId, 'suggestion.downvotes');

    const embed = createEmbed(COLORS.primary)
      .setTitle(`${EMOJIS.suggestion} Suggestion #${suggestion.id}`)
      .setDescription(content)
      .setAuthor({ name: authorName, iconURL: authorIcon })
      .addFields(
        { name: upvotesLabel, value: '0', inline: true },
        { name: downvotesLabel, value: '0', inline: true },
      )
      .setFooter({ text: `${pendingLabel} | CodexDelta` });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`suggest_up_${suggestion.id}`)
        .setEmoji(EMOJIS.arrow_up)
        .setLabel('0')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`suggest_down_${suggestion.id}`)
        .setEmoji(EMOJIS.arrow_down)
        .setLabel('0')
        .setStyle(ButtonStyle.Danger),
    );

    const message = await channel.send({ embeds: [embed], components: [row] });

    await db.suggestion.update({
      where: { id: suggestion.id },
      data: { messageId: message.id },
    });

    if (config.autoThread) {
      await message.startThread({
        name: `Suggestion #${suggestion.id}`,
      }).catch(() => {});
    }

    const msg = await tGuild(guildId, 'suggestion.submit.success', { id: suggestion.id });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
