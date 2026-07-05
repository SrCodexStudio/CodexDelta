import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';
import { relativeTimestamp } from '../../utils/time';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('glist')
    .setDescription('List active giveaways')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.giveaway,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;

    await ensureGuild(guildId);

    const giveaways = await db.giveaway.findMany({
      where: { guildId, ended: false },
      orderBy: { endsAt: 'asc' },
    });

    if (giveaways.length === 0) {
      const msg = await tGuild(guildId, 'giveaway.list.none');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    const lines = giveaways.map((g) => {
      const participants = parseJsonSafe<string[]>(g.participants, []);
      const status = g.paused ? '⏸️ Paused' : '▶️ Active';
      return (
        `**${g.prize}**\n` +
        `Channel: <#${g.channelId}> | Ends: ${relativeTimestamp(g.endsAt)}\n` +
        `Entries: ${participants.length} | Status: ${status}`
      );
    });

    const embed = createEmbed(COLORS.giveaway)
      .setTitle(`${EMOJIS.giveaway} Active Giveaways`)
      .setDescription(lines.join('\n\n'));

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
