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
import { relativeTimestamp } from '../../utils/time';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('gpause')
    .setDescription('Pause or resume a giveaway')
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
      const msg = await tGuild(guildId, 'giveaway.pause.not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (giveaway.ended) {
      const msg = await tGuild(guildId, 'giveaway.pause.already_ended');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const newPaused = !giveaway.paused;

    await db.giveaway.update({
      where: { messageId },
      data: { paused: newPaused },
    });

    const channel = (await interaction.guild!.channels
      .fetch(giveaway.channelId)
      .catch(() => null)) as TextChannel | null;

    if (channel) {
      const message = await channel.messages.fetch(messageId).catch(() => null);
      if (message) {
        const participants = parseJsonSafe<string[]>(giveaway.participants, []);
        const title = newPaused
          ? `⏸️ GIVEAWAY (PAUSED)`
          : `${EMOJIS.giveaway} GIVEAWAY`;

        const embed = createEmbed(COLORS.giveaway)
          .setTitle(title)
          .setDescription(
            `**${giveaway.prize}**\n\n` +
              `**Host:** <@${giveaway.hostId}>\n` +
              `**Ends:** ${relativeTimestamp(giveaway.endsAt)}\n` +
              `**Winners:** ${giveaway.winners}\n` +
              `**Entries:** ${participants.length}`,
          )
          .setFooter({ text: newPaused ? 'Paused | CodexDelta' : 'CodexDelta' });

        const button = new ButtonBuilder()
          .setCustomId('giveaway_enter')
          .setLabel('Enter Giveaway')
          .setStyle(ButtonStyle.Primary)
          .setEmoji(EMOJIS.giveaway);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);
        await message.edit({ embeds: [embed], components: [row] }).catch(() => {});
      }
    }

    const key = newPaused ? 'giveaway.pause.paused' : 'giveaway.pause.resumed';
    const msg = await tGuild(guildId, key, { prize: giveaway.prize });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
