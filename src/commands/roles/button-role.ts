import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  TextChannel,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { createEmbed, successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES, COLORS } from '../../utils/constants';

const STYLE_MAP: Record<string, ButtonStyle> = {
  primary: ButtonStyle.Primary,
  secondary: ButtonStyle.Secondary,
  success: ButtonStyle.Success,
  danger: ButtonStyle.Danger,
};

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('button-role')
    .setDescription('Create a button role message')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel to send the button role message')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    )
    .addRoleOption((o) =>
      o.setName('role').setDescription('Role to assign when clicked').setRequired(true),
    )
    .addStringOption((o) => o.setName('label').setDescription('Button label text'))
    .addStringOption((o) =>
      o
        .setName('style')
        .setDescription('Button style')
        .addChoices(
          { name: 'Primary (Blurple)', value: 'primary' },
          { name: 'Secondary (Grey)', value: 'secondary' },
          { name: 'Success (Green)', value: 'success' },
          { name: 'Danger (Red)', value: 'danger' },
        ),
    )
    .addStringOption((o) => o.setName('title').setDescription('Embed title'))
    .addStringOption((o) => o.setName('description').setDescription('Embed description')),
  category: CATEGORIES.roles,
  async execute(interaction, _client) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;

    const channel = interaction.options.getChannel('channel', true) as TextChannel;
    const role = interaction.options.getRole('role', true);
    const label = interaction.options.getString('label') ?? role.name;
    const styleKey = interaction.options.getString('style') ?? 'primary';
    const title =
      interaction.options.getString('title') ??
      (await tGuild(guildId, 'roles.button_role.default_title'));
    const description =
      interaction.options.getString('description') ??
      (await tGuild(guildId, 'roles.button_role.default_description', {
        role: role.name,
      }));

    const botMember = interaction.guild!.members.me!;
    if (role.position >= botMember.roles.highest.position) {
      const msg = await tGuild(guildId, 'roles.error_role_too_high');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    await ensureGuild(guildId);

    const embed = createEmbed(COLORS.primary)
      .setTitle(title)
      .setDescription(description);

    const sentMessage = await channel.send({ embeds: [embed] });

    const record = await db.reactionRole.create({
      data: {
        guildId,
        channelId: channel.id,
        messageId: sentMessage.id,
        roleId: role.id,
        emoji: label,
        type: 'toggle',
      },
    });

    const buttonStyle = STYLE_MAP[styleKey] ?? ButtonStyle.Primary;
    const button = new ButtonBuilder()
      .setCustomId(`br_${record.id}`)
      .setLabel(label)
      .setStyle(buttonStyle);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);
    await sentMessage.edit({ components: [row] });

    const msg = await tGuild(guildId, 'roles.button_role.success', {
      channel: channel.toString(),
      role: role.name,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
