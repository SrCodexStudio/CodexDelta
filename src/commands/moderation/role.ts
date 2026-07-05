import { SlashCommandBuilder, PermissionFlagsBits, GuildMember } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { errorEmbed, modEmbed } from '../../core/embed';
import { canModerate } from '../../core/permissions';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('role')
    .setDescription('Manage user roles')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a role to a user')
        .addUserOption((o) => o.setName('user').setDescription('The user').setRequired(true))
        .addRoleOption((o) => o.setName('role').setDescription('The role to add').setRequired(true)),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a role from a user')
        .addUserOption((o) => o.setName('user').setDescription('The user').setRequired(true))
        .addRoleOption((o) => o.setName('role').setDescription('The role to remove').setRequired(true)),
    ),
  category: CATEGORIES.moderation,
  cooldown: 3,
  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const target = interaction.options.getUser('user', true);
    const role = interaction.options.getRole('role', true);
    const guildId = interaction.guild!.id;

    await interaction.deferReply();

    const member = interaction.member as GuildMember;
    const targetMember = await interaction.guild!.members.fetch(target.id).catch(() => null);

    if (target.id === interaction.user.id) {
      const msg = await tGuild(guildId, 'common.cannot_self');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (target.id === interaction.guild!.ownerId) {
      const msg = await tGuild(guildId, 'common.cannot_owner');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!targetMember) {
      const msg = await tGuild(guildId, 'common.user_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!canModerate(member, targetMember)) {
      const msg = await tGuild(guildId, 'common.cannot_moderate');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (role.position >= interaction.guild!.members.me!.roles.highest.position) {
      await interaction.editReply({
        embeds: [errorEmbed('I cannot manage a role that is equal to or higher than my highest role.')],
      });
      return;
    }

    if (interaction.user.id !== interaction.guild!.ownerId && role.position >= member.roles.highest.position) {
      await interaction.editReply({
        embeds: [errorEmbed('You cannot manage a role that is equal to or higher than your highest role.')],
      });
      return;
    }

    const reason = `${interaction.user.tag}: Role ${sub}`;

    if (sub === 'add') {
      await targetMember.roles.add(role.id, reason);
    } else {
      await targetMember.roles.remove(role.id, reason);
    }

    await ensureGuild(guildId);
    await client.db.modCase.create({
      data: {
        guildId,
        userId: target.id,
        moderatorId: interaction.user.id,
        action: sub === 'add' ? 'role_add' : 'role_remove',
        reason: `${role.name} (${role.id})`,
      },
    });

    const msg = sub === 'add'
      ? await tGuild(guildId, 'moderation.role.added', { role: role.name, user: target.tag })
      : await tGuild(guildId, 'moderation.role.removed', { role: role.name, user: target.tag });

    await interaction.editReply({
      embeds: [
        modEmbed(sub === 'add' ? 'Role Added' : 'Role Removed', [
          { name: 'User', value: `${target} (${target.tag})` },
          { name: 'Moderator', value: `${interaction.user}` },
          { name: 'Role', value: `<@&${role.id}>` },
        ]).setDescription(msg),
      ],
    });
  },
};

export default command;
