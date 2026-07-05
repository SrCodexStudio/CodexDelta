import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('autorole')
    .setDescription('Manage roles automatically assigned to new members')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a role to auto-assign on join')
        .addRoleOption((o) => o.setName('role').setDescription('Role to auto-assign').setRequired(true)),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a role from auto-assign')
        .addRoleOption((o) => o.setName('role').setDescription('Role to remove from auto-assign').setRequired(true)),
    )
    .addSubcommand((sub) =>
      sub
        .setName('list')
        .setDescription('List all auto-assigned roles'),
    ),
  category: CATEGORIES.welcome,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const subcommand = interaction.options.getSubcommand();

    const config = await db.welcomeConfig.findUnique({ where: { guildId } });
    const currentRoles: string[] = parseJsonSafe(config?.autoRoleIds ?? '[]', []);

    if (subcommand === 'add') {
      const role = interaction.options.getRole('role', true);

      if (currentRoles.includes(role.id)) {
        const text = await tGuild(guildId, 'welcome.autorole.added', { role: `<@&${role.id}>` });
        await interaction.editReply({ embeds: [errorEmbed(text)] });
        return;
      }

      currentRoles.push(role.id);

      await db.welcomeConfig.upsert({
        where: { guildId },
        update: { autoRoleIds: JSON.stringify(currentRoles), autoRoleEnabled: true },
        create: { guildId, autoRoleIds: JSON.stringify(currentRoles), autoRoleEnabled: true },
      });

      const text = await tGuild(guildId, 'welcome.autorole.added', { role: `<@&${role.id}>` });
      await interaction.editReply({ embeds: [successEmbed(text)] });
    } else if (subcommand === 'remove') {
      const role = interaction.options.getRole('role', true);
      const index = currentRoles.indexOf(role.id);

      if (index === -1) {
        const text = await tGuild(guildId, 'welcome.autorole.removed', { role: `<@&${role.id}>` });
        await interaction.editReply({ embeds: [errorEmbed(text)] });
        return;
      }

      currentRoles.splice(index, 1);

      await db.welcomeConfig.upsert({
        where: { guildId },
        update: { autoRoleIds: JSON.stringify(currentRoles) },
        create: { guildId, autoRoleIds: JSON.stringify(currentRoles) },
      });

      const text = await tGuild(guildId, 'welcome.autorole.removed', { role: `<@&${role.id}>` });
      await interaction.editReply({ embeds: [successEmbed(text)] });
    } else {
      if (currentRoles.length === 0) {
        const text = await tGuild(guildId, 'welcome.autorole.empty');
        await interaction.editReply({ embeds: [errorEmbed(text)] });
        return;
      }

      const rolesMention = currentRoles.map((id) => `<@&${id}>`).join(', ');
      const text = await tGuild(guildId, 'welcome.autorole.list', { roles: rolesMention });
      await interaction.editReply({ embeds: [successEmbed(text)] });
    }
  },
};

export default command;
