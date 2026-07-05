import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  GuildMember,
  TextChannel,
  AttachmentBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, ticketEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('ticket-transcript')
    .setDescription('Generate a text transcript of this ticket'),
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

    const generatingMsg = await tGuild(guildId, 'tickets.transcript.generating');
    await interaction.editReply({ embeds: [ticketEmbed(generatingMsg)] });

    const messages = await (interaction.channel as TextChannel).messages.fetch({ limit: 100 });
    const msgs = [...messages.values()].reverse();

    const text = msgs
      .map((m) => {
        const timestamp = m.createdAt.toISOString();
        return `[${timestamp}] ${m.author.tag}: ${m.content || '[no text content]'}`;
      })
      .join('\n');

    const attachment = new AttachmentBuilder(Buffer.from(text), {
      name: `transcript-${ticket.id}.txt`,
    });

    const msg = await tGuild(guildId, 'tickets.transcript.success');
    await interaction.editReply({ embeds: [successEmbed(msg)], files: [attachment] });
  },
};

export default command;
