import { SlashCommandBuilder, PermissionFlagsBits, TextChannel, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-add')
    .setDescription('Add a user to the current ticket channel')
    .addUserOption((o) =>
      o.setName('user').setDescription('The user to add to this ticket').setRequired(true),
    ),
  category: CATEGORIES.tickets,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const channelId = interaction.channel!.id;
    const member = interaction.member as GuildMember;

    const ticket = await client.db.ticket.findUnique({
      where: { channelId },
    });

    if (!ticket) {
      const msg = await tGuild(guildId, 'tickets.close.not_ticket');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const config = await client.db.ticketConfig.findUnique({
      where: { guildId },
    });

    const hasStaffRole = config?.staffRoleId ? member.roles.cache.has(config.staffRoleId) : false;
    const hasManageGuild = member.permissions.has(PermissionFlagsBits.ManageGuild);

    if (!hasStaffRole && !hasManageGuild) {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const targetUser = interaction.options.getUser('user', true);

    try {
      await (interaction.channel as TextChannel).permissionOverwrites.edit(targetUser.id, {
        ViewChannel: true,
        SendMessages: true,
      });

      const msg = await tGuild(guildId, 'tickets.add.success', { user: targetUser.toString() });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    } catch {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
    }
  },
};

export default command;
