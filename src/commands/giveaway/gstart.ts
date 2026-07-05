import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ComponentType,
  TextChannel,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { parseDuration, formatDuration, relativeTimestamp } from '../../utils/time';
import { parseJsonSafe } from '../../utils/helpers';

function buildEmbed(prize: string, hostId: string, endsAt: Date, winners: number, entries: number) {
  return createEmbed(COLORS.giveaway)
    .setTitle(`${EMOJIS.giveaway} GIVEAWAY`)
    .setDescription(
      `**${prize}**\n\n` +
        `**Host:** <@${hostId}>\n` +
        `**Ends:** ${relativeTimestamp(endsAt)}\n` +
        `**Winners:** ${winners}\n` +
        `**Entries:** ${entries}`,
    );
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('gstart')
    .setDescription('Start a new giveaway')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) => o.setName('prize').setDescription('The prize to give away').setRequired(true))
    .addStringOption((o) =>
      o.setName('duration').setDescription('Duration (e.g. 1h, 30m, 1d)').setRequired(true),
    )
    .addIntegerOption((o) =>
      o.setName('winners').setDescription('Number of winners').setMinValue(1).setMaxValue(20),
    )
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel for the giveaway')
        .addChannelTypes(ChannelType.GuildText),
    ),
  category: CATEGORIES.giveaway,
  async execute(interaction) {
    await interaction.deferReply({ flags: 64 });
    const guildId = interaction.guild!.id;

    const prize = interaction.options.getString('prize', true);
    const durationStr = interaction.options.getString('duration', true);
    const winnerCount = interaction.options.getInteger('winners') ?? 1;
    const channel = (interaction.options.getChannel('channel') ?? interaction.channel!) as TextChannel;

    const durationMs = parseDuration(durationStr);
    if (!durationMs) {
      const msg = await tGuild(guildId, 'giveaway.start.invalid_duration');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const endsAt = new Date(Date.now() + durationMs);
    await ensureGuild(guildId);

    const embed = buildEmbed(prize, interaction.user.id, endsAt, winnerCount, 0).setFooter({
      text: `${formatDuration(durationMs)} | CodexDelta`,
    });

    const button = new ButtonBuilder()
      .setCustomId('giveaway_enter')
      .setLabel('Enter Giveaway')
      .setStyle(ButtonStyle.Primary)
      .setEmoji(EMOJIS.giveaway);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);
    const giveawayMsg = await channel.send({ embeds: [embed], components: [row] });

    await db.giveaway.create({
      data: {
        guildId,
        channelId: channel.id,
        messageId: giveawayMsg.id,
        hostId: interaction.user.id,
        prize,
        winners: winnerCount,
        endsAt,
      },
    });

    const successMsg = await tGuild(guildId, 'giveaway.start.success', {
      channel: `${channel}`,
      prize,
    });
    await interaction.editReply({ embeds: [successEmbed(successMsg)] });

    const collector = giveawayMsg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: durationMs,
    });

    collector.on('collect', async (btn) => {
      if (btn.customId !== 'giveaway_enter') return;

      const giveaway = await db.giveaway.findUnique({ where: { messageId: giveawayMsg.id } });
      if (!giveaway || giveaway.ended) return;

      if (giveaway.paused) {
        const pausedMsg = await tGuild(guildId, 'giveaway.start.paused');
        await btn.reply({ embeds: [errorEmbed(pausedMsg)], flags: 64 });
        return;
      }

      const participants = parseJsonSafe<string[]>(giveaway.participants, []);
      if (participants.includes(btn.user.id)) {
        const alreadyMsg = await tGuild(guildId, 'giveaway.start.already_entered');
        await btn.reply({ embeds: [errorEmbed(alreadyMsg)], flags: 64 });
        return;
      }

      participants.push(btn.user.id);
      await db.giveaway.update({
        where: { messageId: giveawayMsg.id },
        data: { participants: JSON.stringify(participants) },
      });

      const updated = buildEmbed(
        giveaway.prize,
        giveaway.hostId,
        giveaway.endsAt,
        giveaway.winners,
        participants.length,
      ).setFooter({ text: `${formatDuration(durationMs)} | CodexDelta` });

      await giveawayMsg.edit({ embeds: [updated], components: [row] }).catch(() => {});

      const enteredMsg = await tGuild(guildId, 'giveaway.start.entered');
      await btn.reply({ embeds: [successEmbed(enteredMsg)], flags: 64 });
    });

    collector.on('end', async () => {
      const giveaway = await db.giveaway.findUnique({ where: { messageId: giveawayMsg.id } });
      if (!giveaway || giveaway.ended) return;

      const participants = parseJsonSafe<string[]>(giveaway.participants, []);
      const shuffled = [...participants].sort(() => Math.random() - 0.5);
      const winners = shuffled.slice(0, Math.min(giveaway.winners, shuffled.length));

      await db.giveaway.update({
        where: { messageId: giveawayMsg.id },
        data: { ended: true, winnerIds: JSON.stringify(winners) },
      });

      const winnerText =
        winners.length > 0
          ? winners.map((id) => `<@${id}>`).join(', ')
          : await tGuild(guildId, 'giveaway.no_winners');

      const endedEmbed = createEmbed(COLORS.giveaway)
        .setTitle(`${EMOJIS.giveaway} GIVEAWAY ENDED`)
        .setDescription(
          `**${giveaway.prize}**\n\n` +
            `**Winners:** ${winnerText}\n` +
            `**Entries:** ${participants.length}`,
        )
        .setFooter({ text: 'Ended | CodexDelta' });

      const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        ButtonBuilder.from(button).setDisabled(true),
      );
      await giveawayMsg.edit({ embeds: [endedEmbed], components: [disabledRow] }).catch(() => {});

      if (winners.length > 0) {
        const announcement = await tGuild(guildId, 'giveaway.winner_announcement', {
          winners: winners.map((id) => `<@${id}>`).join(', '),
          prize: giveaway.prize,
        });
        await channel.send(`${EMOJIS.giveaway} ${announcement}`).catch(() => {});
      }
    });
  },
};

export default command;
