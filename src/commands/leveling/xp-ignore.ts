import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-ignore')
    .setDescription('Ignore or unignore roles from earning XP')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a role to the XP ignore list')
        .addRoleOption((o) =>
          o
            .setName('role')
            .setDescription('The role to ignore')
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a role from the XP ignore list')
        .addRoleOption((o) =>
          o
            .setName('role')
            .setDescription('The role to unignore')
            .setRequired(true),
        ),
    ),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const subcommand = interaction.options.getSubcommand();
    const role = interaction.options.getRole('role', true);

    const config = await client.db.levelConfig.upsert({
      where: { guildId },
      create: { guildId },
      update: {},
    });

    const roles = parseJsonSafe<string[]>(config.ignoredRoles, []);

    if (subcommand === 'add') {
      if (roles.includes(role.id)) {
        const msg = await tGuild(guildId, 'common.error');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      roles.push(role.id);

      await client.db.levelConfig.update({
        where: { guildId },
        data: { ignoredRoles: JSON.stringify(roles) },
      });

      const msg = await tGuild(guildId, 'leveling.ignore.role_added', {
        role: `<@&${role.id}>`,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    // subcommand === 'remove'
    const index = roles.indexOf(role.id);
    if (index === -1) {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    roles.splice(index, 1);

    await client.db.levelConfig.update({
      where: { guildId },
      data: { ignoredRoles: JSON.stringify(roles) },
    });

    const msg = await tGuild(guildId, 'leveling.ignore.role_removed', {
      role: `<@&${role.id}>`,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
