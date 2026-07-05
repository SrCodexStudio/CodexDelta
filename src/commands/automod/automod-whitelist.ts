import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('automod-whitelist')
    .setDescription('Manage automod whitelisted channels and roles')
    .addSubcommand((sub) =>
      sub
        .setName('add-channel')
        .setDescription('Add a channel to the automod whitelist')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('The channel to whitelist')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove-channel')
        .setDescription('Remove a channel from the automod whitelist')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('The channel to remove')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('add-role')
        .setDescription('Add a role to the automod whitelist')
        .addRoleOption((o) =>
          o.setName('role').setDescription('The role to whitelist').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove-role')
        .setDescription('Remove a role from the automod whitelist')
        .addRoleOption((o) =>
          o.setName('role').setDescription('The role to remove').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List all whitelisted channels and roles'),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  category: CATEGORIES.automod,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const subcommand = interaction.options.getSubcommand();

    const config = await db.autoModConfig.upsert({
      where: { guildId },
      update: {},
      create: { guildId },
    });

    const channels: string[] = parseJsonSafe(config.whitelistedChannels, []);
    const roles: string[] = parseJsonSafe(config.whitelistedRoles, []);

    if (subcommand === 'add-channel') {
      const channel = interaction.options.getChannel('channel', true);

      if (channels.includes(channel.id)) {
        const msg = await tGuild(guildId, 'automod.whitelist.channel_added', {
          channel: `<#${channel.id}>`,
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      channels.push(channel.id);

      await db.autoModConfig.upsert({
        where: { guildId },
        update: { whitelistedChannels: JSON.stringify(channels) },
        create: { guildId, whitelistedChannels: JSON.stringify(channels) },
      });

      const message = await tGuild(guildId, 'automod.whitelist.channel_added', {
        channel: `<#${channel.id}>`,
      });
      await interaction.editReply({ embeds: [successEmbed(message)] });
    } else if (subcommand === 'remove-channel') {
      const channel = interaction.options.getChannel('channel', true);
      const index = channels.indexOf(channel.id);

      if (index === -1) {
        const msg = await tGuild(guildId, 'automod.whitelist.channel_removed', {
          channel: `<#${channel.id}>`,
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      channels.splice(index, 1);

      await db.autoModConfig.upsert({
        where: { guildId },
        update: { whitelistedChannels: JSON.stringify(channels) },
        create: { guildId, whitelistedChannels: JSON.stringify(channels) },
      });

      const message = await tGuild(guildId, 'automod.whitelist.channel_removed', {
        channel: `<#${channel.id}>`,
      });
      await interaction.editReply({ embeds: [successEmbed(message)] });
    } else if (subcommand === 'add-role') {
      const role = interaction.options.getRole('role', true);

      if (roles.includes(role.id)) {
        const msg = await tGuild(guildId, 'automod.whitelist.role_added', {
          role: `<@&${role.id}>`,
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      roles.push(role.id);

      await db.autoModConfig.upsert({
        where: { guildId },
        update: { whitelistedRoles: JSON.stringify(roles) },
        create: { guildId, whitelistedRoles: JSON.stringify(roles) },
      });

      const message = await tGuild(guildId, 'automod.whitelist.role_added', {
        role: `<@&${role.id}>`,
      });
      await interaction.editReply({ embeds: [successEmbed(message)] });
    } else if (subcommand === 'remove-role') {
      const role = interaction.options.getRole('role', true);
      const index = roles.indexOf(role.id);

      if (index === -1) {
        const msg = await tGuild(guildId, 'automod.whitelist.role_removed', {
          role: `<@&${role.id}>`,
        });
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      roles.splice(index, 1);

      await db.autoModConfig.upsert({
        where: { guildId },
        update: { whitelistedRoles: JSON.stringify(roles) },
        create: { guildId, whitelistedRoles: JSON.stringify(roles) },
      });

      const message = await tGuild(guildId, 'automod.whitelist.role_removed', {
        role: `<@&${role.id}>`,
      });
      await interaction.editReply({ embeds: [successEmbed(message)] });
    } else {
      const channelList =
        channels.length > 0 ? channels.map((id) => `<#${id}>`).join(', ') : 'None';
      const roleList =
        roles.length > 0 ? roles.map((id) => `<@&${id}>`).join(', ') : 'None';

      const message = `**Channels:** ${channelList}\n**Roles:** ${roleList}`;
      await interaction.editReply({ embeds: [successEmbed(message)] });
    }
  },
};

export default command;
