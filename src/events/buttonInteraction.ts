import {
  TextChannel,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import type { BotEvent } from '../core/event';
import { db, ensureGuild } from '../core/database';
import { ticketEmbed, errorEmbed } from '../core/embed';
import { EMOJIS } from '../utils/constants';
import { parseJsonSafe } from '../utils/helpers';
import { logger } from '../core/logger';

const event: BotEvent<'interactionCreate'> = {
  name: 'interactionCreate',
  async execute(client, interaction) {
    if (!interaction.isButton()) return;
    if (!interaction.guild) return;

    const guildId = interaction.guild.id;

    try {
      if (interaction.customId === 'ticket_create') {
        await handleTicketCreate(interaction, guildId);
        return;
      }

      if (interaction.customId === 'ticket_close_confirm') {
        await handleTicketClose(interaction, guildId);
        return;
      }

      if (interaction.customId === 'giveaway_enter') {
        await handleGiveawayEnter(interaction, guildId);
        return;
      }

      if (interaction.customId.startsWith('suggest_up_') || interaction.customId.startsWith('suggest_down_')) {
        await handleSuggestionVote(interaction, guildId);
        return;
      }

      if (interaction.customId.startsWith('role_')) {
        await handleRoleButton(interaction, guildId);
        return;
      }
    } catch (err) {
      logger.error(`Button interaction error (${interaction.customId})`, err);
      const reply = { embeds: [errorEmbed('An error occurred. Please try again.')], ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply).catch(() => {});
      } else {
        await interaction.reply(reply).catch(() => {});
      }
    }
  },
};

async function handleTicketCreate(interaction: any, guildId: string) {
  await interaction.deferReply({ ephemeral: true });

  const config = await db.ticketConfig.findUnique({ where: { guildId } });
  if (!config) {
    await interaction.editReply({ content: 'Ticket system is not configured.' });
    return;
  }

  const openTickets = await db.ticket.count({
    where: { guildId, userId: interaction.user.id, status: 'open' },
  });

  if (openTickets >= config.maxOpenTickets) {
    await interaction.editReply({ content: `You already have ${openTickets} open ticket(s). Maximum: ${config.maxOpenTickets}.` });
    return;
  }

  const ticketCount = await db.ticket.count({ where: { guildId } });
  const channelName = `ticket-${ticketCount + 1}`;

  const permissionOverwrites = [
    { id: guildId, deny: [PermissionFlagsBits.ViewChannel] },
    { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
    { id: interaction.client.user!.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
  ];

  if (config.staffRoleId) {
    permissionOverwrites.push({
      id: config.staffRoleId,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
    } as any);
  }

  const channel = await interaction.guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: config.categoryId ?? undefined,
    permissionOverwrites,
  });

  await db.ticket.create({
    data: { guildId, channelId: channel.id, userId: interaction.user.id },
  });

  const closeButton = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_close_confirm')
      .setLabel('Close Ticket')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🔒'),
  );

  const welcomeEmbed = ticketEmbed(
    `Welcome ${interaction.user}! ${config.ticketMessage}`,
  ).setTitle(`${EMOJIS.ticket} Ticket #${ticketCount + 1}`);

  await channel.send({ embeds: [welcomeEmbed], components: [closeButton] });
  await interaction.editReply({ content: `Your ticket has been created: ${channel}` });
}

async function handleTicketClose(interaction: any, guildId: string) {
  await interaction.deferReply({ ephemeral: true });

  const ticket = await db.ticket.findUnique({
    where: { channelId: interaction.channel.id },
  });

  if (!ticket) {
    await interaction.editReply({ content: 'This channel is not a ticket.' });
    return;
  }

  await db.ticket.update({
    where: { id: ticket.id },
    data: { status: 'closed', closedAt: new Date() },
  });

  await interaction.editReply({ content: 'This ticket will be closed in 5 seconds...' });
  setTimeout(async () => {
    await interaction.channel.delete().catch(() => {});
  }, 5_000);
}

async function handleGiveawayEnter(interaction: any, guildId: string) {
  const giveaway = await db.giveaway.findUnique({
    where: { messageId: interaction.message.id },
  });

  if (!giveaway || giveaway.ended || giveaway.paused) {
    await interaction.reply({ content: 'This giveaway is no longer active.', ephemeral: true });
    return;
  }

  const participants = parseJsonSafe<string[]>(giveaway.participants, []);

  if (participants.includes(interaction.user.id)) {
    const idx = participants.indexOf(interaction.user.id);
    participants.splice(idx, 1);
    await db.giveaway.update({
      where: { id: giveaway.id },
      data: { participants: JSON.stringify(participants) },
    });
    await interaction.reply({ content: 'You left the giveaway.', ephemeral: true });
  } else {
    participants.push(interaction.user.id);
    await db.giveaway.update({
      where: { id: giveaway.id },
      data: { participants: JSON.stringify(participants) },
    });
    await interaction.reply({ content: `You entered the giveaway! (${participants.length} entries)`, ephemeral: true });
  }
}

async function handleSuggestionVote(interaction: any, guildId: string) {
  const parts = interaction.customId.split('_');
  const voteType = parts[1];
  const suggestionId = parseInt(parts[2]!, 10);

  const suggestion = await db.suggestion.findUnique({ where: { id: suggestionId } });
  if (!suggestion) {
    await interaction.reply({ content: 'Suggestion not found.', ephemeral: true });
    return;
  }

  const field = voteType === 'up' ? 'upvotes' : 'downvotes';
  await db.suggestion.update({
    where: { id: suggestionId },
    data: { [field]: { increment: 1 } },
  });

  await interaction.reply({
    content: `You voted ${voteType === 'up' ? '👍' : '👎'} on suggestion #${suggestionId}.`,
    ephemeral: true,
  });
}

async function handleRoleButton(interaction: any, guildId: string) {
  const roleId = interaction.customId.replace('role_', '');
  const member = interaction.member;
  if (!member) return;

  if (member.roles.cache.has(roleId)) {
    await member.roles.remove(roleId);
    await interaction.reply({ content: `Removed <@&${roleId}>.`, ephemeral: true });
  } else {
    await member.roles.add(roleId);
    await interaction.reply({ content: `Added <@&${roleId}>.`, ephemeral: true });
  }
}

export default event;
