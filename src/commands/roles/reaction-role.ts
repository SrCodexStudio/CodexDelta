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

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('reaction-role')
    .setDescription('Create a reaction role message with a button')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel to send the reaction role message')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    )
    .addRoleOption((o) =>
      o.setName('role').setDescription('Role to assign when clicked').setRequired(true),
    )
    .addStringOption((o) =>
      o.setName('emoji').setDescription('Emoji for the button').setRequired(true),
    )
    .addStringOption((o) => o.setName('title').setDescription('Embed title'))
    .addStringOption((o) => o.setName('description').setDescription('Embed description'))
    .addStringOption((o) =>
      o
        .setName('type')
        .setDescription('Reaction role behavior')
        .addChoices(
          { name: 'Toggle (add/remove)', value: 'toggle' },
          { name: 'Add only', value: 'add' },
          { name: 'Remove only', value: 'remove' },
          { name: 'Unique (removes other roles)', value: 'unique' },
        ),
    ),
  category: CATEGORIES.roles,
  async execute(interaction, _client) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;

    const channel = interaction.options.getChannel('channel', true) as TextChannel;
    const role = interaction.options.getRole('role', true);
    const emoji = interaction.options.getString('emoji', true);
    const title =
      interaction.options.getString('title') ??
      (await tGuild(guildId, 'roles.reaction_role.default_title'));
    const description =
      interaction.options.getString('description') ??
      (await tGuild(guildId, 'roles.reaction_role.default_description', {
        role: role.name,
        emoji,
      }));
    const type = interaction.options.getString('type') ?? 'toggle';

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
        emoji,
        type,
      },
    });

    const button = new ButtonBuilder()
      .setCustomId(`rr_${record.id}`)
      .setEmoji(emoji)
      .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);
    await sentMessage.edit({ components: [row] });

    const msg = await tGuild(guildId, 'roles.reaction_role.success', {
      channel: channel.toString(),
      role: role.name,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
