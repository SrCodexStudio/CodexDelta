import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, warnEmbed, modEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { confirm } from '../../utils/confirmation';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('massban')
    .setDescription('Ban multiple users by ID')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers | PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o.setName('ids').setDescription('Space-separated user IDs to ban').setRequired(true),
    )
    .addStringOption((o) => o.setName('reason').setDescription('Reason for the mass ban').setMaxLength(512)),
  category: CATEGORIES.moderation,
  cooldown: 10,
  async execute(interaction, client) {
    const reason = interaction.options.getString('reason') ?? 'No reason provided';
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const ids = interaction.options
      .getString('ids', true)
      .split(/\s+/)
      .filter((id) => /^\d{17,20}$/.test(id));

    if (ids.length === 0) {
      await interaction.editReply({ embeds: [errorEmbed('No valid user IDs provided.')] });
      return;
    }

    const protectedIds = new Set([
      interaction.user.id,
      interaction.client.user.id,
      interaction.guild!.ownerId,
    ]);
    const originalCount = ids.length;
    const filteredIds = ids.filter((id) => !protectedIds.has(id));
    const skippedCount = originalCount - filteredIds.length;

    if (filteredIds.length === 0) {
      await interaction.editReply({
        embeds: [errorEmbed('All provided IDs belong to protected users (yourself, the bot, or the server owner).')],
      });
      return;
    }

    const confirmMsg = await tGuild(guildId, 'moderation.massban.confirm', { count: filteredIds.length });
    const confirmed = await confirm(interaction, warnEmbed(confirmMsg));

    if (!confirmed) {
      const msg = await tGuild(guildId, 'common.action_cancelled');
      await interaction.editReply({ embeds: [errorEmbed(msg)], components: [] });
      return;
    }

    await ensureGuild(guildId);

    let banned = 0;
    let failed = 0;

    for (const id of filteredIds) {
      try {
        await interaction.guild!.members.ban(id, {
          reason: `${interaction.user.tag}: ${reason}`,
        });

        await client.db.modCase.create({
          data: {
            guildId,
            userId: id,
            moderatorId: interaction.user.id,
            action: 'ban',
            reason: `Mass ban: ${reason}`,
          },
        });

        banned++;
      } catch {
        failed++;
      }
    }

    const msg = await tGuild(guildId, 'moderation.massban.success', { count: banned, reason });

    const fields = [
      { name: 'Moderator', value: `${interaction.user}` },
      { name: 'Reason', value: reason },
      { name: 'Banned', value: `${banned}`, inline: true },
      { name: 'Failed', value: `${failed}`, inline: true },
      { name: 'Total', value: `${filteredIds.length}`, inline: true },
    ];

    if (skippedCount > 0) {
      fields.push({ name: 'Skipped', value: `${skippedCount} protected ID(s) were skipped`, inline: false });
    }

    await interaction.editReply({
      embeds: [modEmbed('Mass Ban', fields).setDescription(msg)],
      components: [],
    });
  },
};

export default command;
