import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed, infoEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('auto-role')
    .setDescription('Manage roles automatically assigned to new members')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add an auto-role for new members')
        .addRoleOption((o) =>
          o.setName('role').setDescription('Role to auto-assign on join').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove an auto-role')
        .addRoleOption((o) =>
          o.setName('role').setDescription('Role to stop auto-assigning').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List all configured auto-roles'),
    ),
  category: CATEGORIES.roles,
  async execute(interaction, _client) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    const subcommand = interaction.options.getSubcommand();

    await ensureGuild(guildId);

    if (subcommand === 'add') {
      await handleAdd(interaction, guildId);
    } else if (subcommand === 'remove') {
      await handleRemove(interaction, guildId);
    } else {
      await handleList(interaction, guildId);
    }
  },
};

async function handleAdd(
  interaction: Parameters<SlashCommand['execute']>[0],
  guildId: string,
): Promise<void> {
  const role = interaction.options.getRole('role', true);

  const botMember = interaction.guild!.members.me!;
  if (role.position >= botMember.roles.highest.position) {
    const msg = await tGuild(guildId, 'roles.error_role_too_high');
    await interaction.editReply({ embeds: [errorEmbed(msg)] });
    return;
  }

  const config = await db.welcomeConfig.findUnique({ where: { guildId } });
  const currentIds = parseJsonSafe<string[]>(config?.autoRoleIds ?? '[]', []);

  if (currentIds.includes(role.id)) {
    const msg = await tGuild(guildId, 'roles.auto_role.already_added', { role: role.name });
    await interaction.editReply({ embeds: [errorEmbed(msg)] });
    return;
  }

  currentIds.push(role.id);

  await db.welcomeConfig.upsert({
    where: { guildId },
    create: {
      guildId,
      autoRoleEnabled: true,
      autoRoleIds: JSON.stringify(currentIds),
    },
    update: {
      autoRoleEnabled: true,
      autoRoleIds: JSON.stringify(currentIds),
    },
  });

  const msg = await tGuild(guildId, 'roles.auto_role.added', { role: role.name });
  await interaction.editReply({ embeds: [successEmbed(msg)] });
}

async function handleRemove(
  interaction: Parameters<SlashCommand['execute']>[0],
  guildId: string,
): Promise<void> {
  const role = interaction.options.getRole('role', true);

  const config = await db.welcomeConfig.findUnique({ where: { guildId } });
  const currentIds = parseJsonSafe<string[]>(config?.autoRoleIds ?? '[]', []);

  if (!currentIds.includes(role.id)) {
    const msg = await tGuild(guildId, 'roles.auto_role.not_found', { role: role.name });
    await interaction.editReply({ embeds: [errorEmbed(msg)] });
    return;
  }

  const updatedIds = currentIds.filter((id) => id !== role.id);

  await db.welcomeConfig.update({
    where: { guildId },
    data: {
      autoRoleEnabled: updatedIds.length > 0,
      autoRoleIds: JSON.stringify(updatedIds),
    },
  });

  const msg = await tGuild(guildId, 'roles.auto_role.removed', { role: role.name });
  await interaction.editReply({ embeds: [successEmbed(msg)] });
}

async function handleList(
  interaction: Parameters<SlashCommand['execute']>[0],
  guildId: string,
): Promise<void> {
  const config = await db.welcomeConfig.findUnique({ where: { guildId } });
  const currentIds = parseJsonSafe<string[]>(config?.autoRoleIds ?? '[]', []);

  if (currentIds.length === 0) {
    const msg = await tGuild(guildId, 'roles.auto_role.empty');
    await interaction.editReply({ embeds: [infoEmbed(msg)] });
    return;
  }

  const roleList = currentIds.map((id) => `- <@&${id}>`).join('\n');
  const title = await tGuild(guildId, 'roles.auto_role.list_title');

  const embed = createEmbed(COLORS.primary)
    .setTitle(title)
    .setDescription(roleList)
    .setFooter({
      text: await tGuild(guildId, 'roles.auto_role.list_footer', {
        count: currentIds.length,
      }),
    });

  await interaction.editReply({ embeds: [embed] });
}

export default command;
