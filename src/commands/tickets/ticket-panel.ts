import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, ticketEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { createEmbed } from '../../core/embed';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-panel')
    .setDescription('Send a ticket panel embed with a Create Ticket button')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel to send the panel in')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('title').setDescription('Custom title for the panel embed'),
    )
    .addStringOption((o) =>
      o.setName('description').setDescription('Custom description for the panel embed'),
    ),
  category: CATEGORIES.tickets,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const channel = interaction.options.getChannel('channel', true) as TextChannel;
    const customTitle = interaction.options.getString('title');
    const customDescription = interaction.options.getString('description');

    const panelTitle = customTitle ?? await tGuild(guildId, 'tickets.create.panel_title');
    const panelDescription = customDescription ?? await tGuild(guildId, 'tickets.create.panel_description');
    const buttonLabel = await tGuild(guildId, 'tickets.create.button_label');

    const panelEmbed = createEmbed(COLORS.ticket)
      .setTitle(`${EMOJIS.ticket} ${panelTitle}`)
      .setDescription(panelDescription);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_create')
        .setLabel(buttonLabel)
        .setStyle(ButtonStyle.Primary)
        .setEmoji(EMOJIS.ticket),
    );

    try {
      await channel.send({ embeds: [panelEmbed], components: [row] });

      const msg = await tGuild(guildId, 'tickets.setup.panel_sent', { channel: channel.toString() });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    } catch {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
    }
  },
};

export default command;
