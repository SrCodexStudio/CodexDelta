import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS, EMOJIS } from '../../utils/constants';

const CATEGORY_VALUES: readonly string[] = Object.values(CATEGORIES);

function isValidCategory(value: string): boolean {
  return CATEGORY_VALUES.includes(value);
}

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('permissions')
    .setDescription('Manage command category permissions for roles')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName('grant')
        .setDescription('Grant a role access to a command category')
        .addRoleOption((o) =>
          o.setName('role').setDescription('The role to grant access to').setRequired(true),
        )
        .addStringOption((o) =>
          o
            .setName('category')
            .setDescription('The command category')
            .setRequired(true)
            .addChoices(
              ...Object.entries(CATEGORIES).map(([, value]) => ({
                name: value,
                value: value,
              })),
            ),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('revoke')
        .setDescription('Revoke a role\'s access to a command category')
        .addRoleOption((o) =>
          o.setName('role').setDescription('The role to revoke access from').setRequired(true),
        )
        .addStringOption((o) =>
          o
            .setName('category')
            .setDescription('The command category')
            .setRequired(true)
            .addChoices(
              ...Object.entries(CATEGORIES).map(([, value]) => ({
                name: value,
                value: value,
              })),
            ),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List all configured role permissions'),
    ),
  category: CATEGORIES.config,
  async execute(interaction) {
    await interaction.deferReply();

    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();

    await ensureGuild(guildId);

    if (subcommand === 'grant') {
      const role = interaction.options.getRole('role', true);
      const category = interaction.options.getString('category', true);

      if (!isValidCategory(category)) {
        const msg = await tGuild(guildId, 'config.permissions.invalid_category');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      const existing = await db.rolePermission.findUnique({
        where: { guildId_roleId_category: { guildId, roleId: role.id, category } },
      });

      if (existing) {
        const msg = await tGuild(guildId, 'config.permissions.already_granted', {
          role: role.name,
          category,
        });
        await interaction.editReply({ embeds: [infoEmbed(msg)] });
        return;
      }

      await db.rolePermission.create({
        data: { guildId, roleId: role.id, category },
      });

      const msg = await tGuild(guildId, 'config.permissions.granted', {
        role: role.name,
        category,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    if (subcommand === 'revoke') {
      const role = interaction.options.getRole('role', true);
      const category = interaction.options.getString('category', true);

      if (!isValidCategory(category)) {
        const msg = await tGuild(guildId, 'config.permissions.invalid_category');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      const existing = await db.rolePermission.findUnique({
        where: { guildId_roleId_category: { guildId, roleId: role.id, category } },
      });

      if (!existing) {
        const msg = await tGuild(guildId, 'config.permissions.not_found', {
          role: role.name,
          category,
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      await db.rolePermission.delete({
        where: { id: existing.id },
      });

      const msg = await tGuild(guildId, 'config.permissions.revoked', {
        role: role.name,
        category,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    // subcommand === 'list'
    const permissions = await db.rolePermission.findMany({
      where: { guildId },
      orderBy: { category: 'asc' },
    });

    if (permissions.length === 0) {
      const msg = await tGuild(guildId, 'config.permissions.none');
      await interaction.editReply({ embeds: [infoEmbed(msg)] });
      return;
    }

    const title = await tGuild(guildId, 'config.permissions.list_title');

    const grouped = new Map<string, string[]>();
    for (const perm of permissions) {
      if (!grouped.has(perm.category)) grouped.set(perm.category, []);
      grouped.get(perm.category)!.push(`<@&${perm.roleId}>`);
    }

    const fields = Array.from(grouped.entries()).map(([category, roles]) => ({
      name: category,
      value: roles.join(', '),
      inline: true,
    }));

    const embed = createEmbed(COLORS.primary)
      .setTitle(`${EMOJIS.lock} ${title}`)
      .addFields(fields)
      .setFooter({ text: 'Use /permissions grant or /permissions revoke to manage' });

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
