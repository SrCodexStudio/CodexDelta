import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, ticketEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-claim')
    .setDescription('Claim a ticket and assign it to yourself'),
  category: CATEGORIES.tickets,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const config = await client.db.ticketConfig.findUnique({ where: { guildId } });
    const member = interaction.member as GuildMember;
    const isStaff =
      (config?.staffRoleId && member.roles.cache.has(config.staffRoleId)) ||
      member.permissions.has(PermissionFlagsBits.ManageGuild);

    if (!isStaff) {
      const msg = await tGuild(guildId, 'common.no_permission');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const ticket = await client.db.ticket.findUnique({
      where: { channelId: interaction.channelId },
    });

    if (!ticket) {
      const msg = await tGuild(guildId, 'tickets.close.not_ticket');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (ticket.claimedBy) {
      const msg = await tGuild(guildId, 'tickets.claim.already_claimed', {
        user: `<@${ticket.claimedBy}>`,
      });
      await interaction.editReply({ embeds: [ticketEmbed(msg)] });
      return;
    }

    await client.db.ticket.update({
      where: { channelId: interaction.channelId },
      data: { claimedBy: interaction.user.id, status: 'claimed' },
    });

    const msg = await tGuild(guildId, 'tickets.claim.success', {
      user: `<@${interaction.user.id}>`,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
