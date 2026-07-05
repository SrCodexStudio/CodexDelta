import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, infoEmbed } from '../../core/embed';
import { db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('sticky-roles')
    .setDescription('View which roles are set as sticky in this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  category: CATEGORIES.roles,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;

    const stickyData = await db.stickyRole.groupBy({
      by: ['roleId'],
      where: {
        member: {
          guildId,
        },
      },
      _count: {
        roleId: true,
      },
    });

    if (stickyData.length === 0) {
      const msg = await tGuild(guildId, 'roles.sticky_roles.none');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    const lines: string[] = [];
    for (const entry of stickyData) {
      const role = await interaction.guild!.roles.fetch(entry.roleId).catch(() => null);
      const roleName = role ? `<@&${entry.roleId}>` : `\`${entry.roleId}\` (deleted)`;
      const countLabel = await tGuild(guildId, 'roles.sticky_roles.member_count', {
        count: entry._count.roleId,
      });
      lines.push(`${roleName} -- ${countLabel}`);
    }

    const title = await tGuild(guildId, 'roles.sticky_roles.title');
    const embed = createEmbed(COLORS.primary)
      .setTitle(title)
      .setDescription(lines.join('\n'));

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
