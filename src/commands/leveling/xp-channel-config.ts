import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed, errorEmbed } from '../../core/embed';
import { ensureGuild } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('xp-channel-config')
    .setDescription('Ignore or unignore channels for XP gain')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('ignore')
        .setDescription('Ignore a channel from earning XP')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('The text channel to ignore')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('unignore')
        .setDescription('Unignore a channel to allow XP gain')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('The text channel to unignore')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    ),
  category: CATEGORIES.leveling,
  async execute(interaction, client) {
    const guildId = interaction.guild!.id;
    await interaction.deferReply();
    await ensureGuild(guildId);

    const subcommand = interaction.options.getSubcommand();
    const channel = interaction.options.getChannel('channel', true);

    const config = await client.db.levelConfig.upsert({
      where: { guildId },
      create: { guildId },
      update: {},
    });

    const channels = parseJsonSafe<string[]>(config.ignoredChannels, []);

    if (subcommand === 'ignore') {
      if (channels.includes(channel.id)) {
        const msg = await tGuild(guildId, 'common.error');
        await interaction.editReply({ embeds: [errorEmbed(msg)] });
        return;
      }

      channels.push(channel.id);

      await client.db.levelConfig.update({
        where: { guildId },
        data: { ignoredChannels: JSON.stringify(channels) },
      });

      const msg = await tGuild(guildId, 'leveling.ignore.channel_added', {
        channel: `<#${channel.id}>`,
      });
      await interaction.editReply({ embeds: [successEmbed(msg)] });
      return;
    }

    // subcommand === 'unignore'
    const index = channels.indexOf(channel.id);
    if (index === -1) {
      const msg = await tGuild(guildId, 'common.error');
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
      return;
    }

    channels.splice(index, 1);

    await client.db.levelConfig.update({
      where: { guildId },
      data: { ignoredChannels: JSON.stringify(channels) },
    });

    const msg = await tGuild(guildId, 'leveling.ignore.channel_removed', {
      channel: `<#${channel.id}>`,
    });
    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
