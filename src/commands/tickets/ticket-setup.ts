import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-setup')
    .setDescription('Configure the ticket system for this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addRoleOption((o) =>
      o.setName('staff-role').setDescription('The role that can manage tickets').setRequired(true),
    )
    .addChannelOption((o) =>
      o
        .setName('category')
        .setDescription('Category channel where tickets will be created')
        .addChannelTypes(ChannelType.GuildCategory),
    )
    .addChannelOption((o) =>
      o
        .setName('log-channel')
        .setDescription('Channel where ticket logs will be sent')
        .addChannelTypes(ChannelType.GuildText),
    )
    .addIntegerOption((o) =>
      o
        .setName('max-tickets')
        .setDescription('Maximum open tickets per user (1-10)')
        .setMinValue(1)
        .setMaxValue(10),
    ),
  category: CATEGORIES.tickets,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const staffRole = interaction.options.getRole('staff-role', true);
    const category = interaction.options.getChannel('category');
    const logChannel = interaction.options.getChannel('log-channel');
    const maxTickets = interaction.options.getInteger('max-tickets') ?? 3;

    try {
      await client.db.ticketConfig.upsert({
        where: { guildId },
        create: {
          guildId,
          staffRoleId: staffRole.id,
          categoryId: category?.id ?? null,
          logChannelId: logChannel?.id ?? null,
          maxOpenTickets: maxTickets,
        },
        update: {
          staffRoleId: staffRole.id,
          categoryId: category?.id ?? undefined,
          logChannelId: logChannel?.id ?? undefined,
          maxOpenTickets: maxTickets,
        },
      });

      const msg = await tGuild(guildId, 'tickets.setup.success');
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    } catch {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
    }
  },
};

export default command;
