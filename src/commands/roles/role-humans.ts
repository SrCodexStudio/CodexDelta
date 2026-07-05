import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { CATEGORIES } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('role-humans')
    .setDescription('Add or remove a role from all human (non-bot) members')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption((o) =>
      o.setName('role').setDescription('The role to add or remove').setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName('action')
        .setDescription('Whether to add or remove the role')
        .addChoices(
          { name: 'Add', value: 'add' },
          { name: 'Remove', value: 'remove' },
        ),
    ),
  category: CATEGORIES.roles,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const role = interaction.options.getRole('role', true);
    const action = interaction.options.getString('action') ?? 'add';

    const guildRole = await interaction.guild!.roles.fetch(role.id);
    if (!guildRole) {
      const msg = await tGuild(guildId, 'roles.role_humans.role_not_found');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    if (!guildRole.editable) {
      const msg = await tGuild(guildId, 'roles.role_humans.role_not_editable', { role: guildRole.name });
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    const members = await interaction.guild!.members.fetch();
    const humans = members.filter((m) => !m.user.bot);

    if (humans.size === 0) {
      const msg = await tGuild(guildId, 'roles.role_humans.no_humans');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    const startMsg = await tGuild(guildId, 'roles.role_humans.processing', {
      action,
      role: guildRole.name,
      total: humans.size,
    });
    await interaction.editReply({ embeds: [infoEmbed(startMsg)] });

    let processed = 0;
    let failed = 0;

    for (const [, member] of humans) {
      try {
        if (action === 'add') {
          await member.roles.add(guildRole);
        } else {
          await member.roles.remove(guildRole);
        }
      } catch {
        failed++;
      }

      processed++;

      if (processed % 10 === 0) {
        const progressMsg = await tGuild(guildId, 'roles.role_humans.progress', {
          processed,
          total: humans.size,
        });
        await interaction.editReply({ embeds: [infoEmbed(progressMsg)] }).catch(() => {});
      }

      await new Promise((r) => setTimeout(r, 1000));
    }

    const successCount = processed - failed;
    const doneMsg = await tGuild(guildId, 'roles.role_humans.done', {
      action,
      role: guildRole.name,
      count: successCount,
      failed,
    });
    await interaction.editReply({ embeds: [successEmbed(doneMsg)] });
  },
};

export default command;
