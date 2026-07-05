import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  TextChannel,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('gend')
    .setDescription('End a giveaway early')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o.setName('message_id').setDescription('The giveaway message ID').setRequired(true),
    ),
  category: CATEGORIES.giveaway,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const messageId = interaction.options.getString('message_id', true);

    await ensureGuild(guildId);

    const giveaway = await db.giveaway.findFirst({ where: { messageId, guildId } });

    if (!giveaway) {
      const msg = await tGuild(guildId, 'giveaway.end.not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (giveaway.ended) {
      const msg = await tGuild(guildId, 'giveaway.end.already_ended');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const participants = parseJsonSafe<string[]>(giveaway.participants, []);
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    const winners = shuffled.slice(0, Math.min(giveaway.winners, shuffled.length));

    await db.giveaway.update({
      where: { messageId },
      data: { ended: true, winnerIds: JSON.stringify(winners) },
    });

    const channel = (await interaction.guild!.channels
      .fetch(giveaway.channelId)
      .catch(() => null)) as TextChannel | null;

    if (channel) {
      const message = await channel.messages.fetch(messageId).catch(() => null);
      if (message) {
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

        const disabledButton = new ButtonBuilder()
          .setCustomId('giveaway_enter')
          .setLabel('Enter Giveaway')
          .setStyle(ButtonStyle.Primary)
          .setEmoji(EMOJIS.giveaway)
          .setDisabled(true);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(disabledButton);
        await message.edit({ embeds: [endedEmbed], components: [row] }).catch(() => {});
      }

      if (winners.length > 0) {
        const announcement = await tGuild(guildId, 'giveaway.winner_announcement', {
          winners: winners.map((id) => `<@${id}>`).join(', '),
          prize: giveaway.prize,
        });
        await channel.send(`${EMOJIS.giveaway} ${announcement}`).catch(() => {});
      }
    }

    const msg = await tGuild(guildId, 'giveaway.end.success', { prize: giveaway.prize });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
