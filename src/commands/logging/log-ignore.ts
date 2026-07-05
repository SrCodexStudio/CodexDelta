import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import type { SlashCommand } from '../../core/command';
import { tGuild } from '../../core/i18n';
import { successEmbed } from '../../core/embed';
import { ensureGuild, db } from '../../core/database';
import { CATEGORIES } from '../../utils/constants';
import { parseJsonSafe } from '../../utils/helpers';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('log-ignore')
    .setDescription('Toggle ignoring a channel from logging')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('The channel to ignore or unignore')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    ),
  category: CATEGORIES.logging,
  async execute(interaction) {
    await interaction.deferReply();
    const guildId = interaction.guild!.id;
    await ensureGuild(guildId);

    const channel = interaction.options.getChannel('channel', true);

    const config = await db.logConfig.upsert({
      where: { guildId },
      update: {},
      create: { guildId },
    });

    const ignored: string[] = parseJsonSafe(config.ignoredChannels, []);
    const index = ignored.indexOf(channel.id);

    let msg: string;
    if (index !== -1) {
      ignored.splice(index, 1);
      msg = await tGuild(guildId, 'logging.ignore.removed', { channel: `<#${channel.id}>` });
    } else {
      ignored.push(channel.id);
      msg = await tGuild(guildId, 'logging.ignore.added', { channel: `<#${channel.id}>` });
    }

    await db.logConfig.update({
      where: { guildId },
      data: { ignoredChannels: JSON.stringify(ignored) },
    });

    await interaction.editReply({ embeds: [successEmbed(msg)] });
  },
};

export default command;
