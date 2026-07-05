import { SlashCommandBuilder, TextChannel } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, createEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-close')
    .setDescription('Close the current ticket channel'),
  category: CATEGORIES.tickets,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const channelId = interaction.channel!.id;

    const ticket = await client.db.ticket.findUnique({
      where: { channelId },
    });

    if (!ticket) {
      const msg = await tGuild(guildId, 'tickets.close.not_ticket');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await client.db.ticket.update({
      where: { channelId },
      data: {
        status: 'closed',
        closedAt: new Date(),
      },
    });

    const config = await client.db.ticketConfig.findUnique({
      where: { guildId },
    });

    if (config?.logChannelId) {
      const logChannel = interaction.guild!.channels.cache.get(config.logChannelId) as TextChannel | undefined;
      if (logChannel) {
        const creator = await interaction.client.users.fetch(ticket.userId).catch(() => null);
        const logEmbed = createEmbed(COLORS.ticket)
          .setTitle(`${EMOJIS.lock} Ticket Closed`)
          .addFields(
            { name: 'Ticket', value: `#${ticket.id}`, inline: true },
            { name: 'Topic', value: ticket.topic, inline: true },
            { name: 'Closed By', value: `${interaction.user}`, inline: true },
            { name: 'Created By', value: creator ? `${creator}` : ticket.userId, inline: true },
            { name: 'Created At', value: `<t:${Math.floor(ticket.createdAt.getTime() / 1000)}:F>`, inline: true },
          );

        await logChannel.send({ embeds: [logEmbed] }).catch(() => {});
      }
    }

    const msg = await tGuild(guildId, 'tickets.close.success');
    await interaction.editReply({ embeds: [successEmbed(msg)] });

    const channel = interaction.channel as TextChannel;
    setTimeout(() => {
      channel.delete().catch(() => {});
    }, 5000);
  },
};

export default command;
