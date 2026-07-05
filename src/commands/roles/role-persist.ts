import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { ensureMember, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('role-persist')
    .setDescription('Enable or disable sticky roles (persist through leave/rejoin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption((o) =>
      o.setName('role').setDescription('The role to make sticky').setRequired(true),
    )
    .addBooleanOption((o) =>
      o.setName('enabled').setDescription('Whether to enable or disable persistence').setRequired(true),
    ),
  category: CATEGORIES.roles,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const role = interaction.options.getRole('role', true);
    const enabled = interaction.options.getBoolean('enabled', true);

    const guildRole = await interaction.guild!.roles.fetch(role.id);
    if (!guildRole) {
      const msg = await tGuild(guildId, 'roles.role_persist.role_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (enabled) {
      const members = await interaction.guild!.members.fetch();
      const membersWithRole = members.filter((m) => m.roles.cache.has(guildRole.id));

      if (membersWithRole.size === 0) {
        const msg = await tGuild(guildId, 'roles.role_persist.no_members_with_role', {
          role: guildRole.name,
        });
        await interaction.editReply({ embeds: [infoEmbed(msg)] });
        return;
      }

      let created = 0;
      for (const [, member] of membersWithRole) {
        try {
          const dbMember = await ensureMember(guildId, member.id);
          await db.stickyRole.upsert({
            where: {
              memberId_roleId: {
                memberId: dbMember.id,
                roleId: guildRole.id,
              },
            },
            create: {
              memberId: dbMember.id,
              roleId: guildRole.id,
            },
            update: {},
          });
          created++;
        } catch {
          // Skip members that fail
        }
      }

      const msg = await tGuild(guildId, 'roles.role_persist.enabled', {
        role: guildRole.name,
        count: created,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    } else {
      const memberIds = await db.guildMember.findMany({
        where: { guildId },
        select: { id: true },
      });

      const idList = memberIds.map((m) => m.id);

      const { count } = await db.stickyRole.deleteMany({
        where: {
          roleId: guildRole.id,
          memberId: { in: idList },
        },
      });

      const msg = await tGuild(guildId, 'roles.role_persist.disabled', {
        role: guildRole.name,
        count,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
    }
  },
};

export default command;
