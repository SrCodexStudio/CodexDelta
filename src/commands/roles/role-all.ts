import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('role-all')
    .setDescription('Add or remove a role from all server members')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption((o) =>
      o.setName('role').setDescription('Role to add or remove').setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName('action')
        .setDescription('Whether to add or remove the role')
        .addChoices(
          { name: 'Add to all', value: 'add' },
          { name: 'Remove from all', value: 'remove' },
        ),
    ),
  category: CATEGORIES.roles,
  async execute(interaction, _client) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;

    const role = interaction.options.getRole('role', true);
    const action = interaction.options.getString('action') ?? 'add';

    const botMember = interaction.guild!.members.me!;
    if (role.position >= botMember.roles.highest.position) {
      const msg = await tGuild(guildId, 'roles.error_role_too_high');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (role.managed) {
      const msg = await tGuild(guildId, 'roles.error_role_managed');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await ensureGuild(guildId);

    const members = await interaction.guild!.members.fetch();
    const total = members.size;
    let processed = 0;
    let modified = 0;
    let failed = 0;

    const startMsg = await tGuild(guildId, 'roles.role_all.started', {
      action,
      role: role.name,
      total,
    });
    await interaction.editReply({ embeds: [infoEmbed(startMsg)] });

    for (const [, member] of members) {
      if (member.user.bot) {
        processed++;
        continue;
      }

      try {
        if (action === 'add') {
          if (!member.roles.cache.has(role.id)) {
            await member.roles.add(role.id);
            modified++;
          }
        } else {
          if (member.roles.cache.has(role.id)) {
            await member.roles.remove(role.id);
            modified++;
          }
        }
      } catch {
        failed++;
      }

      processed++;

      if (processed % 10 === 0) {
        const progressMsg = await tGuild(guildId, 'roles.role_all.progress', {
          processed,
          total,
          modified,
        });
        await interaction.editReply({ embeds: [infoEmbed(progressMsg)] }).catch(() => {});
      }

      await new Promise((r) => setTimeout(r, 1000));
    }

    const doneMsg = await tGuild(guildId, 'roles.role_all.success', {
      action,
      role: role.name,
      modified,
      total: processed,
      failed,
    });
    await interaction.editReply({ embeds: [successEmbed(doneMsg)] });
  },
};

export default command;
