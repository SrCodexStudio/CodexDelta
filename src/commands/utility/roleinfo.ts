import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed } from '../../core/embed';
import { COLORS, CATEGORIES } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';
import { relativeTimestamp, fullTimestamp } from '../../utils/time';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('roleinfo')
    .setDescription('Display detailed information about a role')
    .addRoleOption((o) =>
      o.setName('role').setDescription('The role to inspect').setRequired(true),
    ),
  category: CATEGORIES.utility,
  cooldown: 5,
  async execute(interaction) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();

    const role = interaction.options.getRole('role', true);
    const guildRole = await interaction.guild!.roles.fetch(role.id);
    if (!guildRole) {
      await interaction.editReply({ content: 'Role not found.' });
      return;
    }

    const title = await tGuild(guildId, 'utility.roleinfo.title', { role: guildRole.name });
    const idLabel = await tGuild(guildId, 'utility.roleinfo.id');
    const colorLabel = await tGuild(guildId, 'utility.roleinfo.color');
    const membersLabel = await tGuild(guildId, 'utility.roleinfo.members');
    const positionLabel = await tGuild(guildId, 'utility.roleinfo.position');
    const mentionableLabel = await tGuild(guildId, 'utility.roleinfo.mentionable');
    const hoistedLabel = await tGuild(guildId, 'utility.roleinfo.hoisted');
    const createdLabel = await tGuild(guildId, 'utility.roleinfo.created');

    const permissions = guildRole.permissions.toArray();
    const maxPerms = 10;
    const displayedPerms = permissions.slice(0, maxPerms);
    const remaining = permissions.length - maxPerms;
    const permsValue = permissions.length > 0
      ? displayedPerms.map((p) => `\`${p}\``).join(', ') + (remaining > 0 ? ` and ${remaining} more` : '')
      : 'None';

    const embed = createEmbed(guildRole.color || COLORS.info)
      .setTitle(title)
      .addFields(
        { name: idLabel, value: `\`${guildRole.id}\``, inline: true },
        { name: colorLabel, value: `\`${guildRole.hexColor}\``, inline: true },
        { name: membersLabel, value: `\`${formatNumber(guildRole.members.size)}\``, inline: true },
        { name: positionLabel, value: `\`${guildRole.position}\``, inline: true },
        { name: mentionableLabel, value: guildRole.mentionable ? '✅ Yes' : '❌ No', inline: true },
        { name: hoistedLabel, value: guildRole.hoist ? '✅ Yes' : '❌ No', inline: true },
        { name: createdLabel, value: `${fullTimestamp(guildRole.createdAt)}\n${relativeTimestamp(guildRole.createdAt)}`, inline: false },
        { name: `Permissions (${permissions.length})`, value: permsValue, inline: false },
      );

    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
