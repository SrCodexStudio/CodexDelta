import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  GuildMember,
  TextChannel,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-rename')
    .setDescription('Rename the current ticket channel')
    .addStringOption((o) =>
      o.setName('name').setDescription('New name for the ticket channel').setRequired(true),
    ),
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

    const name = interaction.options.getString('name', true);
    await (interaction.channel as TextChannel).setName(name);

    const msg = await tGuild(guildId, 'tickets.rename.success', { name });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
