import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseDuration, formatDuration, relativeTimestamp } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('temp-role')
    .setDescription('Assign a temporary role to a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption((o) =>
      o.setName('user').setDescription('The user to give the role to').setRequired(true),
    )
    .addRoleOption((o) =>
      o.setName('role').setDescription('The role to assign temporarily').setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('duration').setDescription('How long to keep the role (e.g. 1h, 30m, 7d)').setRequired(true),
    ),
  category: CATEGORIES.roles,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const targetUser = interaction.options.getUser('user', true);
    const role = interaction.options.getRole('role', true);
    const durationInput = interaction.options.getString('duration', true);

    const durationMs = parseDuration(durationInput);
    if (!durationMs) {
      const msg = await tGuild(guildId, 'roles.temp_role.invalid_duration', { input: durationInput });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const guildRole = await interaction.guild!.roles.fetch(role.id);
    if (!guildRole) {
      const msg = await tGuild(guildId, 'roles.temp_role.role_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!guildRole.editable) {
      const msg = await tGuild(guildId, 'roles.temp_role.role_not_editable', { role: guildRole.name });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const targetMember = await interaction.guild!.members.fetch(targetUser.id).catch(() => null);
    if (!targetMember) {
      const msg = await tGuild(guildId, 'roles.temp_role.member_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await targetMember.roles.add(guildRole);

    const expiresAt = new Date(Date.now() + durationMs);

    await ensureGuild(guildId);
    await db.tempRole.upsert({
      where: {
        guildId_userId_roleId: {
          guildId,
          userId: targetUser.id,
          roleId: guildRole.id,
        },
      },
      create: {
        guildId,
        userId: targetUser.id,
        roleId: guildRole.id,
        expiresAt,
      },
      update: {
        expiresAt,
      },
    });

    setTimeout(async () => {
      try {
        const guild = await interaction.client.guilds.fetch(guildId);
        const member = await guild.members.fetch(targetUser.id).catch(() => null);
        if (member) {
          await member.roles.remove(guildRole.id).catch(() => {});
        }
        await db.tempRole.deleteMany({
          where: {
            guildId,
            userId: targetUser.id,
            roleId: guildRole.id,
          },
        });
      } catch {
        // Member may have left or role may have been deleted
      }
    }, durationMs);

    const msg = await tGuild(guildId, 'roles.temp_role.success', {
      user: targetUser.toString(),
      role: guildRole.name,
      duration: formatDuration(durationMs),
      expires: relativeTimestamp(expiresAt),
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
