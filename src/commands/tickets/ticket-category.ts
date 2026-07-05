import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed, ticketEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

interface TicketPanel {
  name: string;
  description: string;
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-category')
    .setDescription('Manage ticket categories/panels')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Create a new ticket panel')
        .addStringOption((o) =>
          o.setName('name').setDescription('Panel name').setRequired(true),
        )
        .addStringOption((o) =>
          o.setName('description').setDescription('Panel description'),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Delete a ticket panel')
        .addStringOption((o) =>
          o.setName('name').setDescription('Panel name to delete').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List all ticket panels'),
    ),
  category: CATEGORIES.tickets,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();
    await interaction.deferReply();
    await ensureGuild(guildId);

    const config = await client.db.ticketConfig.findUnique({ where: { guildId } });

    if (!config) {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const panels = parseJsonSafe<TicketPanel[]>(config.panels, []);

    switch (subcommand) {
      case 'create': {
        const name = interaction.options.getString('name', true);
        const description = interaction.options.getString('description') ?? '';

        const exists = panels.some(
          (p) => p.name.toLowerCase() === name.toLowerCase(),
        );

        if (exists) {
          const msg = await tGuild(guildId, 'tickets.category.already_exists', { name });
          await interaction.editReply({ embeds: [errorEmbed(msg)] });
          return;
        }

        panels.push({ name, description });

        await client.db.ticketConfig.update({
          where: { guildId },
          data: { panels: JSON.stringify(panels) },
        });

        const msg = await tGuild(guildId, 'tickets.category.created', { name });
        await interaction.editReply({ embeds: [successEmbed(msg)] });
        break;
      }

      case 'delete': {
        const name = interaction.options.getString('name', true);

        const index = panels.findIndex(
          (p) => p.name.toLowerCase() === name.toLowerCase(),
        );

        if (index === -1) {
          const msg = await tGuild(guildId, 'tickets.category.not_found', { name });
          await interaction.editReply({ embeds: [errorEmbed(msg)] });
          return;
        }

        panels.splice(index, 1);

        await client.db.ticketConfig.update({
          where: { guildId },
          data: { panels: JSON.stringify(panels) },
        });

        const msg = await tGuild(guildId, 'tickets.category.deleted', { name });
        await interaction.editReply({ embeds: [successEmbed(msg)] });
        break;
      }

      case 'list': {
        if (panels.length === 0) {
          const msg = await tGuild(guildId, 'tickets.category.empty');
          await interaction.editReply({ embeds: [ticketEmbed(msg)] });
          return;
        }

        const title = await tGuild(guildId, 'tickets.category.list_title');
        const embed = createEmbed(COLORS.ticket).setTitle(
          `${EMOJIS.ticket} ${title}`,
        );

        for (const panel of panels) {
          embed.addFields({
            name: panel.name,
            value: panel.description || '-',
            inline: true,
          });
        }

        await interaction.editReply({ embeds: [embed] });
        break;
      }
    }
  },
};

export default command;
