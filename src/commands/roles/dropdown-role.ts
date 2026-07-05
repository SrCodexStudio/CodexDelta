import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  TextChannel,
  StringSelectMenuBuilder,
  ActionRowBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('dropdown-role')
    .setDescription('Create a dropdown menu for role selection')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel to send the dropdown role message')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('title').setDescription('Embed title').setRequired(true),
    )
    .addRoleOption((o) =>
      o.setName('role1').setDescription('First role (required)').setRequired(true),
    )
    .addStringOption((o) => o.setName('label1').setDescription('Label for role 1'))
    .addRoleOption((o) => o.setName('role2').setDescription('Second role'))
    .addStringOption((o) => o.setName('label2').setDescription('Label for role 2'))
    .addRoleOption((o) => o.setName('role3').setDescription('Third role'))
    .addStringOption((o) => o.setName('label3').setDescription('Label for role 3'))
    .addRoleOption((o) => o.setName('role4').setDescription('Fourth role'))
    .addStringOption((o) => o.setName('label4').setDescription('Label for role 4'))
    .addRoleOption((o) => o.setName('role5').setDescription('Fifth role'))
    .addStringOption((o) => o.setName('label5').setDescription('Label for role 5'))
    .addStringOption((o) => o.setName('description').setDescription('Embed description')),
  category: CATEGORIES.roles,
  async execute(interaction, _client) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;

    const channel = interaction.options.getChannel('channel', true) as TextChannel;
    const title = interaction.options.getString('title', true);
    const description = interaction.options.getString('description');
    const botMember = interaction.guild!.members.me!;

    const roles: { roleId: string; roleName: string; label: string }[] = [];

    for (let i = 1; i <= 5; i++) {
      const role = interaction.options.getRole(`role${i}`);
      if (!role) continue;

      if (role.position >= botMember.roles.highest.position) {
        const msg = await tGuild(guildId, 'roles.error_role_too_high');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      const label = interaction.options.getString(`label${i}`) ?? role.name;
      roles.push({ roleId: role.id, roleName: role.name, label });
    }

    if (roles.length === 0) {
      const msg = await tGuild(guildId, 'roles.dropdown_role.no_roles');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await ensureGuild(guildId);

    const embed = createEmbed(COLORS.primary).setTitle(title);
    if (description) {
      embed.setDescription(description);
    } else {
      const roleList = roles.map((r) => `- **${r.label}**: <@&${r.roleId}>`).join('\n');
      const defaultDesc = await tGuild(guildId, 'roles.dropdown_role.default_description');
      embed.setDescription(`${defaultDesc}\n\n${roleList}`);
    }

    const sentMessage = await channel.send({ embeds: [embed] });

    const dbRecords = await Promise.all(
      roles.map((r) =>
        db.reactionRole.create({
          data: {
            guildId,
            channelId: channel.id,
            messageId: sentMessage.id,
            roleId: r.roleId,
            emoji: r.label,
            type: 'toggle',
          },
        }),
      ),
    );

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId(`dr_${sentMessage.id}`)
      .setPlaceholder(
        await tGuild(guildId, 'roles.dropdown_role.placeholder'),
      )
      .setMinValues(0)
      .setMaxValues(dbRecords.length)
      .addOptions(
        roles.map((r) => ({
          label: r.label,
          value: r.roleId,
          description: r.roleName !== r.label ? r.roleName : undefined,
        })),
      );

    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);
    await sentMessage.edit({ components: [row] });

    const msg = await tGuild(guildId, 'roles.dropdown_role.success', {
      channel: channel.toString(),
      count: roles.length,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
