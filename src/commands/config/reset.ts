import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { confirm } from '../../utils/confirmation';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('reset')
    .setDescription('Reset ALL bot data for this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  category: CATEGORIES.config,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply({ ephemeral: true });

    const confirmMsg = await tGuild(guildId, 'config.reset.confirm');
    const confirmEmbed = createEmbed(COLORS.error)
      .setTitle(`${EMOJIS.warning} Reset All Data`)
      .setDescription(confirmMsg);

    const confirmed = await confirm(interaction, confirmEmbed);
    if (!confirmed) {
      const cancelMsg = await tGuild(guildId, 'config.reset.cancelled');
      await interaction.editReply({ embeds: [errorEmbed(cancelMsg)], components: [] });
      return;
    }

    // Delete the guild record; cascading deletes handle all related data
    await db.guild.delete({ where: { id: guildId } }).catch(() => {});

    // Re-create a fresh guild entry
    await ensureGuild(guildId);

    const msg = await tGuild(guildId, 'config.reset.success');
    await interaction.editReply({ embeds: [successEmbed(msg)], components: [] });
  },
};

export default command;
